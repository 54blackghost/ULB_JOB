-- ============================================================================
-- ULB JOB : PRIX, PAIEMENTS, ABONNEMENTS, CV ET OFFRES PREMIUM
-- ============================================================================
--
-- À exécuter APRÈS ulb_job_database.sql :
--   Dashboard Supabase > SQL Editor > New query > coller tout > « Run ».
--
-- BON À SAVOIR
--   - Aucune donnée n'est supprimée. Deux règles de LECTURE des offres sont
--     remplacées (étape 6) pour pouvoir cacher les offres Premium.
--   - Le fichier peut être exécuté plusieurs fois sans risque : tes prix et ton
--     seuil Premium ne sont pas remis à zéro.
--   - En cas d'erreur, rien n'est enregistré (transaction).
--
-- QUI DÉCIDE QU'UN PAIEMENT EST VALIDE ?
--   Jamais le navigateur. Seule l'Edge Function « saspay », qui interroge
--   SasPay avec la clé secrète, peut appeler les fonctions de paiement.
-- ============================================================================

begin;

-- ÉTAPE 1 : PRIX --------------------------------------------------------------
-- Modifiables depuis l'administration du site, sans toucher au code.
create table if not exists public.products (
  id         text primary key check (id in ('cv', 'starter', 'pro')),
  label      text not null,
  amount     int not null check (amount between 100 and 10000000),
  currency   text not null default 'XAF' check (currency ~ '^[A-Z]{3}$'),
  updated_at timestamptz not null default now()
);
insert into public.products (id, label, amount) values
  ('cv',      'Création d''un CV',            1500),
  ('starter', 'Abonnement Starter (1 mois)',  5000),
  ('pro',     'Abonnement Pro (1 mois)',     10000)
on conflict (id) do nothing;

-- ÉTAPE 2 : PAIEMENTS ET ABONNEMENTS ------------------------------------------
-- « on delete set null » : l'historique comptable reste si le compte est supprimé.
create table if not exists public.payments (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid references auth.users (id) on delete set null,
  product             text not null references public.products (id),
  amount              int not null,        -- prix au moment de l'achat
  currency            text not null,
  customer_email      text not null,
  status              text not null default 'pending' check (status in ('pending', 'paid', 'failed')),
  provider_session_id text unique,         -- session de paiement SasPay
  checkout_url        text,
  provider_reference  text,
  paid_at             timestamptz,
  used_at             timestamptz,         -- CV payé : date de création du CV
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index if not exists payments_user_idx   on public.payments (user_id, created_at desc);
create index if not exists payments_status_idx on public.payments (status, created_at desc);

-- Une ligne = une période d'un mois payée.
create table if not exists public.subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  plan       text not null check (plan in ('starter', 'pro')),
  starts_at  timestamptz not null,
  ends_at    timestamptz not null,
  payment_id uuid unique references public.payments (id) on delete set null,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index if not exists subscriptions_user_idx on public.subscriptions (user_id, ends_at desc);

-- ÉTAPE 3 : CV CRÉÉS SUR LE SITE ----------------------------------------------
create table if not exists public.resumes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  title      text not null check (char_length(btrim(title)) between 1 and 120),
  content    jsonb not null default '{}'
             check (jsonb_typeof(content) = 'object' and char_length(content::text) <= 60000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists resumes_user_idx on public.resumes (user_id, updated_at desc);

-- ÉTAPE 4 : ACCOMPAGNEMENT (10 heures par mois d'abonnement Pro) --------------
create table if not exists public.coaching_requests (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles (id) on delete cascade,
  subscription_id uuid not null references public.subscriptions (id) on delete cascade,
  topic           text not null check (char_length(btrim(topic)) between 10 and 2000),
  contact         text not null check (char_length(btrim(contact)) between 5 and 160),
  hours           numeric(3, 1) not null check (hours between 0.5 and 10),
  status          text not null default 'open' check (status in ('open', 'scheduled', 'done', 'cancelled')),
  reply           text check (char_length(reply) <= 2000),  -- réponse de l'équipe
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists coaching_user_idx         on public.coaching_requests (user_id, created_at desc);
create index if not exists coaching_status_idx       on public.coaching_requests (status, created_at);
create index if not exists coaching_subscription_idx on public.coaching_requests (subscription_id);

-- ÉTAPE 5 : OFFRES, DOMAINE ET CLASSEMENT PREMIUM -----------------------------
alter table public.jobs add column if not exists sector text check (char_length(sector) <= 120);
-- auto = selon le salaire ; basic / premium = choix de l'administration.
alter table public.jobs add column if not exists premium_mode text not null default 'auto'
  check (premium_mode in ('auto', 'basic', 'premium'));
-- Résultat, calculé par la base à chaque enregistrement.
alter table public.jobs add column if not exists is_premium boolean not null default false;
create index if not exists jobs_premium_idx on public.jobs (is_premium, published_at desc);

-- Salaire mensuel (en FCFA) à partir duquel une offre devient Premium.
alter table public.site_settings add column if not exists premium_salary_min int not null default 300000
  check (premium_salary_min > 0);

-- Seules les devises à parité FIXE avec le franc CFA sont comparées. Pour les
-- autres (dollar, naira...), l'administration classe l'offre elle-même.
create or replace function private.job_is_premium(
  mode text, salary_min numeric, salary_max numeric, currency text)
returns boolean language sql stable set search_path = '' as $$
  select case mode
    when 'premium' then true
    when 'basic' then false
    else coalesce(
      coalesce(salary_max, salary_min)
        * case currency when 'XAF' then 1 when 'XOF' then 1 when 'EUR' then 655.957 end
      >= (select premium_salary_min from public.site_settings limit 1), false)
  end
$$;

create or replace function private.before_job_premium()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not (auth.uid() is null or private.is_admin()) then
    if tg_op = 'INSERT' then
      new.premium_mode := 'auto';
    elsif new.premium_mode <> old.premium_mode then
      raise exception 'Le classement Premium est réservé à l''administration.' using errcode = '42501';
    end if;
  end if;
  new.is_premium := private.job_is_premium(new.premium_mode, new.salary_min, new.salary_max, new.currency);
  return new;
end $$;
create or replace trigger before_job_premium before insert or update on public.jobs
  for each row execute function private.before_job_premium();

-- Reclasse les offres « auto » quand le seuil change.
create or replace function private.reclassify_jobs()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.jobs j set premium_mode = premium_mode
  where j.is_premium <> private.job_is_premium(j.premium_mode, j.salary_min, j.salary_max, j.currency);
  return null;
end $$;
create or replace trigger reclassify_jobs after update of premium_salary_min on public.site_settings
  for each row when (old.premium_salary_min is distinct from new.premium_salary_min)
  execute function private.reclassify_jobs();

-- Classe les offres déjà présentes.
update public.jobs j set premium_mode = premium_mode
where j.is_premium <> private.job_is_premium(j.premium_mode, j.salary_min, j.salary_max, j.currency);

-- ÉTAPE 6 : QUI VOIT LES OFFRES PREMIUM ? -------------------------------------
-- Formule en cours d'un membre : 'free', 'starter' ou 'pro'.
create or replace function private.plan_of(target_user uuid)
returns text language sql stable security definer set search_path = '' as $$
  select coalesce((
    select s.plan from public.subscriptions s
    join public.user_roles r on r.user_id = s.user_id and not r.is_suspended
    where s.user_id = target_user and now() >= s.starts_at and now() < s.ends_at
    order by s.plan = 'pro' desc limit 1), 'free')
$$;

create or replace function private.is_pro()
returns boolean language sql stable security definer set search_path = '' as $$
  select private.plan_of((select auth.uid())) = 'pro'
$$;

-- Visiteur : offres publiées de base uniquement.
drop policy if exists "visiteur lit offres" on public.jobs;
create policy "visiteur lit offres" on public.jobs for select to anon
  using (status = 'published' and not is_premium and private.is_company_active(company_id));

-- Membre : idem, plus toutes les offres Premium avec un abonnement Pro.
-- L'entreprise, l'administration et les candidats ayant postulé gardent l'accès.
drop policy if exists "membre lit offres" on public.jobs;
create policy "membre lit offres" on public.jobs for select to authenticated
  using ((status = 'published' and private.is_company_active(company_id)
          and (not is_premium or (select private.is_pro())))
         or private.is_company_member(company_id)
         or private.has_applied(id)
         or (select private.is_admin()));

-- Postuler à une offre Premium demande aussi l'abonnement Pro.
create or replace function private.is_job_open(target_job uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.jobs j
    where j.id = target_job and j.status = 'published'
      and j.application_url is null
      and (j.deadline is null or j.deadline >= current_date)
      and (not j.is_premium or private.is_pro())
      and private.is_company_active(j.company_id))
$$;

-- Aperçu verrouillé : titre, lieu et contrat SEULEMENT. La recherche ne porte
-- que sur le titre, pour ne rien révéler de la description ni de l'entreprise.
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

create or replace function public.get_locked_jobs(
  job_slug text default null, search text default null, in_country text default null,
  in_city text default null, in_category text default null, in_contract text default null,
  only_remote boolean default false, since_days int default null, max_rows int default 3)
returns table (slug text, title text, city text, country text, contract_type text,
               category text, published_at timestamptz, total bigint)
language sql stable set search_path = '' as $$
  select * from private.locked_jobs(job_slug, search, in_country, in_city, in_category,
                                    in_contract, only_remote, since_days, max_rows)
$$;

-- ÉTAPE 7 : ALERTES EN TEMPS RÉEL, RÉSERVÉES AUX ABONNÉS ----------------------
-- Starter : offres de base de son domaine.
-- Pro     : offres de son domaine + toutes les offres Premium.
-- « Son domaine » = le domaine d'activité du profil, ou une de ses compétences.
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
    cross join lateral (select private.plan_of(a.user_id) as plan) f
    where (new.is_premium and f.plan = 'pro')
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

-- ÉTAPE 8 : FONCTIONS DE PAIEMENT (Edge Function uniquement) ------------------
-- Prépare un achat. Le prix vient de la table products, jamais du navigateur.
create or replace function public.start_payment(buyer uuid, wanted text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  item    public.products;
  account record;
  pay     public.payments;
begin
  select u.email::text as email, r.role, r.is_suspended,
         nullif(btrim(concat_ws(' ', p.first_name, p.last_name)), '') as full_name
    into account
  from auth.users u
  join public.user_roles r on r.user_id = u.id
  left join public.profiles p on p.id = u.id
  where u.id = buyer;
  if not found or account.is_suspended then
    raise exception 'Ce compte ne peut pas effectuer de paiement.' using errcode = '42501';
  end if;
  if account.role <> 'candidate' then
    raise exception 'Les formules sont réservées aux comptes candidats.' using errcode = 'P0001';
  end if;
  if account.email is null then
    raise exception 'Ajoute un email à ton compte avant de payer.' using errcode = 'P0001';
  end if;

  select * into item from public.products where id = wanted;
  if not found then
    raise exception 'Produit inconnu.' using errcode = 'P0001';
  end if;

  -- Un seul achat à la fois par personne : évite les doublons d'un double clic.
  perform pg_advisory_xact_lock(hashtextextended(buyer::text, 0));

  if wanted = 'cv' then
    if private.plan_of(buyer) = 'pro' then
      raise exception 'La création de CV est incluse dans ton abonnement Pro.' using errcode = 'P0001';
    end if;
    if exists (select 1 from public.payments
               where user_id = buyer and product = 'cv' and status = 'paid' and used_at is null) then
      raise exception 'Tu as déjà un CV payé à créer.' using errcode = 'P0001';
    end if;
  end if;

  -- Reprend un achat récent non terminé plutôt que d'en ouvrir un second.
  select * into pay from public.payments
  where user_id = buyer and product = wanted and status = 'pending'
    and amount = item.amount and currency = item.currency
    and created_at > now() - interval '45 minutes'
  order by created_at desc limit 1;
  if not found then
    insert into public.payments (user_id, product, amount, currency, customer_email)
    values (buyer, wanted, item.amount, item.currency, account.email)
    returning * into pay;
  end if;

  return jsonb_build_object(
    'id', pay.id, 'user_id', pay.user_id, 'amount', pay.amount, 'currency', pay.currency,
    'status', pay.status, 'provider_session_id', pay.provider_session_id,
    'checkout_url', pay.checkout_url, 'label', item.label, 'email', account.email,
    'name', coalesce(account.full_name, split_part(account.email, '@', 1)));
end $$;

-- Relie l'achat à la session SasPay. La première session enregistrée gagne.
create or replace function public.attach_checkout(payment uuid, session_id text, url text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  saved text;
begin
  update public.payments set provider_session_id = session_id, checkout_url = url, updated_at = now()
  where id = payment and provider_session_id is null;
  select checkout_url into saved from public.payments where id = payment;
  return saved;
end $$;

-- Enregistre le résultat vérifié auprès de SasPay et ouvre les droits.
-- Peut être appelée plusieurs fois : un paiement n'est jamais compté deux fois.
create or replace function public.settle_payment(
  payment uuid, outcome text, paid_amount numeric default null,
  paid_currency text default null, reference text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare
  pay      public.payments;
  begins   timestamptz;
  one_month constant interval := interval '1 month';
begin
  select * into pay from public.payments where id = payment for update;
  if not found then
    raise exception 'Paiement introuvable.' using errcode = 'P0002';
  end if;
  if pay.status = 'paid' or outcome not in ('paid', 'failed') then
    return pay.status;
  end if;

  if outcome = 'failed' then
    update public.payments set status = 'failed', updated_at = now() where id = pay.id;
    return 'failed';
  end if;

  if paid_amount is distinct from pay.amount::numeric or paid_currency is distinct from pay.currency then
    raise exception 'Montant ou devise incorrect pour le paiement %.', pay.id using errcode = 'P0001';
  end if;

  update public.payments
  set status = 'paid', paid_at = now(), provider_reference = reference, updated_at = now()
  where id = pay.id;
  if pay.user_id is null then  -- compte supprimé entre-temps
    return 'paid';
  end if;

  if pay.product in ('starter', 'pro') then
    perform pg_advisory_xact_lock(hashtextextended(pay.user_id::text, 0));
    if pay.product = 'pro' then
      -- Pro commence tout de suite (ou à la suite du Pro en cours).
      select greatest(now(), max(ends_at)) into begins
      from public.subscriptions where user_id = pay.user_id and plan = 'pro';
      -- Les jours Starter restants ne sont pas perdus : ils sont reportés.
      update public.subscriptions
      set ends_at = ends_at + one_month,
          starts_at = case when starts_at > now() then starts_at + one_month else starts_at end
      where user_id = pay.user_id and plan = 'starter' and ends_at > now();
    else
      -- Starter commence après toutes les périodes déjà payées.
      select greatest(now(), max(ends_at)) into begins
      from public.subscriptions where user_id = pay.user_id;
    end if;
    insert into public.subscriptions (user_id, plan, starts_at, ends_at, payment_id)
    values (pay.user_id, pay.product, begins, begins + one_month, pay.id);
  end if;

  insert into public.notifications (user_id, type, title, body, link)
  select pay.user_id, 'payment', 'Paiement confirmé', label,
         case when pay.product = 'cv' then '/account/cv' else '/account' end
  from public.products where id = pay.product;
  return 'paid';
end $$;

-- ÉTAPE 9 : FONCTIONS APPELÉES PAR LE SITE ------------------------------------
-- Formule, CV disponibles et heures d'accompagnement de la personne connectée.
create or replace function private.my_billing()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  uid    uuid := auth.uid();
  mine   text := private.plan_of(auth.uid());
  period public.subscriptions;
begin
  select * into period from public.subscriptions s
  where s.user_id = uid and s.plan = 'pro' and now() >= s.starts_at and now() < s.ends_at
  order by s.starts_at limit 1;
  return jsonb_build_object(
    'plan', mine,
    'ends_at', (select max(ends_at) from public.subscriptions s where s.user_id = uid and s.plan = mine),
    'cv_credits', (select count(*) from public.payments
                   where user_id = uid and product = 'cv' and status = 'paid' and used_at is null),
    'coaching_total', case when mine = 'pro' then 10 else 0 end,
    'coaching_used', coalesce((select sum(hours) from public.coaching_requests
                               where subscription_id = period.id and status <> 'cancelled'), 0),
    'coaching_renews_at', case when mine = 'pro' then period.ends_at end);
end $$;

create or replace function public.get_my_billing()
returns jsonb language sql stable set search_path = '' as $$
  select private.my_billing()
$$;

-- Crée un CV : gratuit avec Pro, sinon consomme un paiement de CV.
create or replace function private.new_resume(resume_title text, resume_content jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid    uuid := auth.uid();
  credit uuid;
  made   uuid;
begin
  if private.my_role() is null then
    raise exception 'Action non autorisée.' using errcode = '42501';
  end if;
  if private.plan_of(uid) <> 'pro' then
    select id into credit from public.payments
    where user_id = uid and product = 'cv' and status = 'paid' and used_at is null
    order by paid_at limit 1 for update;
    if credit is null then
      raise exception 'La création d''un CV demande un paiement ou un abonnement Pro.' using errcode = 'P0001';
    end if;
    update public.payments set used_at = now(), updated_at = now() where id = credit;
  end if;
  insert into public.resumes (user_id, title, content)
  values (uid, resume_title, coalesce(resume_content, '{}'::jsonb))
  returning id into made;
  return made;
end $$;

create or replace function public.create_resume(resume_title text, resume_content jsonb)
returns uuid language sql set search_path = '' as $$
  select private.new_resume(resume_title, resume_content)
$$;

-- Demande d'accompagnement, dans la limite des 10 heures de la période.
create or replace function private.new_coaching(request_topic text, request_contact text, request_hours numeric)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid    uuid := auth.uid();
  period uuid;
  used   numeric;
  made   uuid;
begin
  if private.plan_of(uid) <> 'pro' then
    raise exception 'L''accompagnement est réservé aux abonnés Pro.' using errcode = 'P0001';
  end if;
  -- Verrouille la période : deux demandes simultanées ne dépassent pas 10 h.
  select id into period from public.subscriptions
  where user_id = uid and plan = 'pro' and now() >= starts_at and now() < ends_at
  order by starts_at limit 1 for update;
  select coalesce(sum(hours), 0) into used from public.coaching_requests
  where subscription_id = period and status <> 'cancelled';
  if used + request_hours > 10 then
    raise exception 'Il te reste % h d''accompagnement ce mois-ci.', trim_scale(10 - used) using errcode = 'P0001';
  end if;
  insert into public.coaching_requests (user_id, subscription_id, topic, contact, hours)
  values (uid, period, request_topic, request_contact, request_hours)
  returning id into made;
  return made;
end $$;

create or replace function public.request_coaching(
  request_topic text, request_contact text, request_hours numeric)
returns uuid language sql set search_path = '' as $$
  select private.new_coaching(request_topic, request_contact, request_hours)
$$;

-- Le membre peut annuler tant que la séance n'est pas planifiée.
create or replace function private.drop_coaching(request uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.coaching_requests set status = 'cancelled', updated_at = now()
  where id = request and user_id = auth.uid() and status = 'open';
  if not found then
    raise exception 'Cette demande ne peut plus être annulée ici.' using errcode = 'P0001';
  end if;
end $$;

create or replace function public.cancel_coaching(request uuid)
returns void language sql set search_path = '' as $$
  select private.drop_coaching(request)
$$;

-- Prévient le membre quand l'équipe répond ou planifie.
create or replace function private.notify_coaching()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is distinct from new.user_id then
    insert into public.notifications (user_id, type, title, body, link)
    values (new.user_id, 'coaching', 'Ton accompagnement a été mis à jour',
            left(coalesce(new.reply, new.topic), 200), '/account/coaching');
  end if;
  return new;
end $$;
create or replace trigger notify_coaching after update of status, reply on public.coaching_requests
  for each row when ((old.status, old.reply) is distinct from (new.status, new.reply))
  execute function private.notify_coaching();

create or replace trigger set_updated_at before update on public.products
  for each row execute function private.set_updated_at();
create or replace trigger set_updated_at before update on public.resumes
  for each row execute function private.set_updated_at();
create or replace trigger set_updated_at before update on public.coaching_requests
  for each row execute function private.set_updated_at();

-- ÉTAPE 10 : SÉCURITÉ ---------------------------------------------------------
alter table public.products          enable row level security;
alter table public.payments          enable row level security;
alter table public.subscriptions     enable row level security;
alter table public.resumes           enable row level security;
alter table public.coaching_requests enable row level security;

revoke all on public.products, public.payments, public.subscriptions,
  public.resumes, public.coaching_requests from anon, authenticated;
grant all on public.products, public.payments, public.subscriptions,
  public.resumes, public.coaching_requests to service_role;

grant select on public.products to anon, authenticated;
grant update (amount) on public.products to authenticated;             -- admin (RLS)
grant select on public.payments, public.subscriptions to authenticated; -- jamais d'écriture
grant select, delete on public.resumes to authenticated;
grant update (title, content) on public.resumes to authenticated;       -- création : create_resume
grant select on public.coaching_requests to authenticated;
grant update (status, hours, reply) on public.coaching_requests to authenticated;  -- admin (RLS)

drop policy if exists "lecture prix" on public.products;
create policy "lecture prix" on public.products for select to anon, authenticated using (true);
drop policy if exists "admin modifie prix" on public.products;
create policy "admin modifie prix" on public.products for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists "lecture paiements" on public.payments;
create policy "lecture paiements" on public.payments for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

drop policy if exists "lecture abonnements" on public.subscriptions;
create policy "lecture abonnements" on public.subscriptions for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

drop policy if exists "lecture cv" on public.resumes;
create policy "lecture cv" on public.resumes for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "modification cv" on public.resumes;
create policy "modification cv" on public.resumes for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "suppression cv" on public.resumes;
create policy "suppression cv" on public.resumes for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "lecture accompagnement" on public.coaching_requests;
create policy "lecture accompagnement" on public.coaching_requests for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
drop policy if exists "admin traite accompagnement" on public.coaching_requests;
create policy "admin traite accompagnement" on public.coaching_requests for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Fonctions : tout est fermé, puis on ouvre le strict nécessaire.
revoke all on function
  private.job_is_premium(text, numeric, numeric, text), private.before_job_premium(), private.reclassify_jobs(),
  private.plan_of(uuid), private.is_pro(), private.my_billing(), private.new_resume(text, jsonb),
  private.new_coaching(text, text, numeric), private.drop_coaching(uuid), private.notify_coaching(),
  private.locked_jobs(text, text, text, text, text, text, boolean, int, int),
  public.get_locked_jobs(text, text, text, text, text, text, boolean, int, int),
  public.get_my_billing(), public.create_resume(text, jsonb),
  public.request_coaching(text, text, numeric), public.cancel_coaching(uuid),
  public.start_payment(uuid, text), public.attach_checkout(uuid, text, text),
  public.settle_payment(uuid, text, numeric, text, text)
  from public, anon, authenticated;

grant execute on function
  private.locked_jobs(text, text, text, text, text, text, boolean, int, int),
  public.get_locked_jobs(text, text, text, text, text, text, boolean, int, int)
  to anon, authenticated;
grant execute on function
  private.is_pro(), private.my_billing(), public.get_my_billing(),
  private.new_resume(text, jsonb), public.create_resume(text, jsonb),
  private.new_coaching(text, text, numeric), public.request_coaching(text, text, numeric),
  private.drop_coaching(uuid), public.cancel_coaching(uuid)
  to authenticated;
-- Paiements : uniquement la clé secrète du serveur.
grant execute on function
  public.start_payment(uuid, text), public.attach_checkout(uuid, text, text),
  public.settle_payment(uuid, text, numeric, text, text)
  to service_role;

commit;

notify pgrst, 'reload schema';
