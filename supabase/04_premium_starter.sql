-- ============================================================================
-- ULB JOB : STARTER OUVRE LES OFFRES PREMIUM DE SON DOMAINE
-- ============================================================================
--
-- À exécuter APRÈS 03_abonnements_paiements.sql :
--   Dashboard Supabase > SQL Editor > New query > coller tout > « Run ».
--
-- CE QUI CHANGE
--   - Le seuil Premium passe de 300 000 à 150 000 FCFA par mois, sauf si tu
--     l'as déjà modifié. Il reste réglable dans Administration > Paramètres.
--   - Starter voit les offres Premium de SON domaine et peut y postuler.
--   - Pro voit toujours toutes les offres Premium.
--
-- POURQUOI LE DOMAINE EST-IL FIXÉ À L'ACHAT ?
--   Sinon, il suffirait de changer le domaine de son profil pour ouvrir toutes
--   les offres Premium au prix de Starter. Il change au renouvellement suivant.
--
-- Aucune donnée n'est supprimée. Le fichier peut être exécuté plusieurs fois.
-- ============================================================================

begin;

-- ÉTAPE 1 : NOUVEAU SEUIL -----------------------------------------------------
alter table public.site_settings alter column premium_salary_min set default 150000;
-- Les offres « automatiques » sont reclassées par le déclencheur du fichier 03.
update public.site_settings set premium_salary_min = 150000 where premium_salary_min = 300000;

-- ÉTAPE 2 : DOMAINE DE L'ABONNEMENT -------------------------------------------
alter table public.payments      add column if not exists sector text;
alter table public.subscriptions add column if not exists sector text;

-- Abonnements Starter déjà payés : le domaine actuel du profil.
update public.subscriptions s set sector = p.sector
from public.profiles p
where p.id = s.user_id and s.plan = 'starter' and s.sector is null;

-- Copie le domaine du profil sur l'achat, et l'exige pour Starter.
create or replace function private.before_payment_sector()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.product = 'starter' then
    select nullif(btrim(sector), '') into new.sector from public.profiles where id = new.user_id;
    if new.sector is null then
      raise exception 'Choisis d''abord ton domaine d''activité dans ton profil : Starter ouvre les offres de ce domaine.'
        using errcode = 'P0001';
    end if;
  end if;
  return new;
end $$;
create or replace trigger before_payment_sector before insert on public.payments
  for each row execute function private.before_payment_sector();

-- Corriger son domaine avant d'avoir payé met à jour l'achat en attente.
create or replace function private.after_profile_sector()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.payments set sector = btrim(new.sector)
  where user_id = new.id and product = 'starter' and status = 'pending';
  return null;
end $$;
create or replace trigger after_profile_sector after update of sector on public.profiles
  for each row when (new.sector is distinct from old.sector and btrim(new.sector) <> '')
  execute function private.after_profile_sector();

-- Puis de l'achat vers l'abonnement.
create or replace function private.before_subscription_sector()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.plan = 'starter' and new.sector is null then
    select sector into new.sector from public.payments where id = new.payment_id;
  end if;
  return new;
end $$;
create or replace trigger before_subscription_sector before insert on public.subscriptions
  for each row execute function private.before_subscription_sector();

-- ÉTAPE 3 : QUI OUVRE UNE OFFRE PREMIUM ? -------------------------------------
create or replace function private.opens_premium(target_user uuid, job_sector text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.subscriptions s
    join public.user_roles r on r.user_id = s.user_id and not r.is_suspended
    where s.user_id = target_user and now() >= s.starts_at and now() < s.ends_at
      and (s.plan = 'pro'
           or (s.plan = 'starter' and lower(btrim(s.sector)) = lower(btrim(job_sector)))))
$$;

create or replace function private.can_open_premium(job_sector text)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.opens_premium((select auth.uid()), job_sector)
$$;

drop policy if exists "membre lit offres" on public.jobs;
create policy "membre lit offres" on public.jobs for select to authenticated
  using ((status = 'published' and private.is_company_active(company_id)
          and (not is_premium or private.can_open_premium(sector)))
         or private.is_company_member(company_id)
         or private.has_applied(id)
         or (select private.is_admin()));

-- Postuler suit exactement la même règle.
create or replace function private.is_job_open(target_job uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.jobs j
    where j.id = target_job and j.status = 'published'
      and j.application_url is null
      and (j.deadline is null or j.deadline >= current_date)
      and (not j.is_premium or private.can_open_premium(j.sector))
      and private.is_company_active(j.company_id))
$$;

-- L'aperçu verrouillé ne montre que les offres que la personne ne peut pas ouvrir.
create or replace function private.locked_jobs(
  job_slug text, search text, in_country text, in_city text, in_category text,
  in_contract text, only_remote boolean, since_days int, max_rows int)
returns table (slug text, title text, city text, country text, contract_type text,
               category text, published_at timestamptz, total bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if private.is_pro() or private.is_admin() then
    return;
  end if;
  return query
    select j.slug, j.title, j.city, j.country, j.contract_type, c.name, j.published_at, count(*) over ()
    from public.jobs j
    join public.job_categories c on c.id = j.category_id
    where j.status = 'published' and j.is_premium
      and (j.deadline is null or j.deadline >= current_date)
      and private.is_company_active(j.company_id)
      and not private.can_open_premium(j.sector)
      and not private.is_company_member(j.company_id)
      and not private.has_applied(j.id)
      and (job_slug is null or j.slug = job_slug)
      and (search is null or strpos(lower(j.title), lower(btrim(search))) > 0)
      and (in_country is null or j.country = in_country)
      and (in_city is null or strpos(lower(j.city), lower(btrim(in_city))) > 0)
      and (in_category is null or c.name = in_category)
      and (in_contract is null or j.contract_type = in_contract)
      and (not coalesce(only_remote, false) or j.location_type = 'À distance')
      and (since_days is null or j.published_at >= now() - make_interval(days => since_days))
    order by j.published_at desc, j.id
    limit least(greatest(coalesce(max_rows, 3), 1), 24);
end $$;

-- ÉTAPE 4 : ALERTES EN DIRECT -------------------------------------------------
-- Premium : tous les Pro, et les Starter du domaine. Base : domaine ou compétence.
create or replace function private.notify_matching_candidates()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.published_at is null) then
    insert into public.notifications (user_id, type, title, body, link)
    select p.id, 'job_match',
           case when new.is_premium then 'Nouvelle offre Premium' else 'Nouvelle offre dans ton domaine' end,
           new.title, '/jobs/' || new.slug
    from (select distinct s.user_id from public.subscriptions s
          where now() >= s.starts_at and now() < s.ends_at) a
    join public.user_roles r on r.user_id = a.user_id and r.role = 'candidate' and not r.is_suspended
    join public.profile_private pp on pp.user_id = a.user_id and pp.job_alerts
    join public.profiles p on p.id = a.user_id
    where (new.is_premium and private.opens_premium(a.user_id, new.sector))
       or (not new.is_premium and (
             lower(btrim(p.sector)) = lower(btrim(new.sector))
             or exists (
               select 1 from public.profile_skills ps
               join public.skills s on s.id = ps.skill_id
               where ps.user_id = p.id
                 and lower(btrim(s.name)) in (select lower(btrim(x)) from unnest(new.required_skills) as x))));
  end if;
  return new;
end $$;

-- ÉTAPE 5 : LE SITE AFFICHE LE DOMAINE DE L'ABONNEMENT ------------------------
create or replace function public.get_my_billing()
returns jsonb language sql stable set search_path = '' as $$
  select private.my_billing() || jsonb_build_object('sector', (
    select s.sector from public.subscriptions s
    where s.user_id = (select auth.uid()) and s.plan = 'starter'
      and now() >= s.starts_at and now() < s.ends_at
    order by s.starts_at limit 1))
$$;

-- ÉTAPE 6 : SÉCURITÉ ----------------------------------------------------------
-- opens_premium accepte n'importe quel membre : jamais appelable depuis le site.
revoke all on function
  private.opens_premium(uuid, text), private.can_open_premium(text),
  private.before_payment_sector(), private.before_subscription_sector(), private.after_profile_sector()
  from public, anon, authenticated;
grant execute on function private.can_open_premium(text) to authenticated;

commit;

notify pgrst, 'reload schema';
