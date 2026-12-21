-- ============================================================================
-- ULB JOB : GESTION DE L'ÉQUIPE D'UNE ENTREPRISE
-- ============================================================================
--
-- À exécuter APRÈS ulb_job_database.sql :
--   Dashboard Supabase > SQL Editor > New query > coller tout > « Run ».
--
-- BON À SAVOIR
--   - Aucune table n'est modifiée et aucune donnée n'est supprimée.
--   - Le fichier peut être exécuté plusieurs fois sans risque.
--   - En cas d'erreur, rien n'est enregistré (transaction).
--
-- POURQUOI DES FONCTIONS ?
--   Les emails des comptes sont privés : le site ne peut pas les lire.
--   Ces deux fonctions vérifient d'abord les droits de la personne connectée,
--   puis renvoient ou modifient uniquement ce qui concerne SON entreprise.
--   Changer un rôle ou retirer un membre passe déjà par les règles RLS
--   de la table company_members.
-- ============================================================================

begin;

-- ÉTAPE 1 : LISTE DE L'ÉQUIPE -------------------------------------------------
-- Visible par les membres de l'entreprise et les administrateurs.
create or replace function private.company_team(target_company uuid)
returns table (user_id uuid, email text, full_name text, role public.company_member_role)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (private.is_company_member(target_company) or private.is_admin()) then
    raise exception 'Cette équipe est réservée aux membres de l''entreprise.' using errcode = '42501';
  end if;
  return query
    select m.user_id, u.email::text,
           nullif(btrim(concat_ws(' ', p.first_name, p.last_name)), ''), m.role
    from public.company_members m
    join auth.users u on u.id = m.user_id
    left join public.profiles p on p.id = m.user_id
    where m.company_id = target_company
    order by m.role, m.created_at;
end $$;

create or replace function public.get_company_team(target_company uuid)
returns table (user_id uuid, email text, full_name text, role public.company_member_role)
language sql stable set search_path = '' as $$
  select * from private.company_team(target_company)
$$;

-- ÉTAPE 2 : AJOUT D'UN MEMBRE PAR EMAIL ---------------------------------------
-- Réservé aux propriétaires. La personne doit déjà avoir un compte recruteur ou
-- entreprise, confirmé et non suspendu. Le message d'erreur est volontairement le
-- même dans tous les cas : il ne révèle pas si un email possède un compte.
create or replace function private.add_team_member(
  target_company uuid, member_email text, member_role public.company_member_role)
returns void language plpgsql security definer set search_path = '' as $$
declare
  member uuid;
begin
  if not (private.is_company_owner(target_company) or private.is_admin()) then
    raise exception 'Seul un propriétaire peut ajouter un membre.' using errcode = '42501';
  end if;

  select u.id into member
  from auth.users u
  join public.user_roles r on r.user_id = u.id
  where lower(u.email::text) = lower(btrim(member_email))
    and u.email_confirmed_at is not null
    and r.role <> 'candidate' and not r.is_suspended;
  if member is null then
    raise exception 'Aucun compte recruteur actif ne correspond à cet email.' using errcode = 'P0001';
  end if;

  insert into public.company_members (company_id, user_id, role)
  values (target_company, member, member_role)
  on conflict do nothing;
  if not found then
    raise exception 'Cette personne fait déjà partie de l''équipe.' using errcode = 'P0001';
  end if;

  insert into public.notifications (user_id, type, title, body, link)
  select member, 'company', 'Tu as rejoint une entreprise', c.name, '/recruiter'
  from public.companies c where c.id = target_company;
end $$;

create or replace function public.add_company_member(
  target_company uuid, member_email text,
  member_role public.company_member_role default 'recruiter')
returns void language sql set search_path = '' as $$
  select private.add_team_member(target_company, member_email, member_role)
$$;

-- ÉTAPE 3 : SÉCURITÉ -----------------------------------------------------------
-- Supabase ouvre par défaut les nouvelles fonctions aux visiteurs : on referme.
revoke all on function
  private.company_team(uuid), public.get_company_team(uuid),
  private.add_team_member(uuid, text, public.company_member_role),
  public.add_company_member(uuid, text, public.company_member_role)
  from public, anon, authenticated;
grant execute on function
  private.company_team(uuid), public.get_company_team(uuid),
  private.add_team_member(uuid, text, public.company_member_role),
  public.add_company_member(uuid, text, public.company_member_role)
  to authenticated;

-- Rend les fonctions disponibles immédiatement pour le site.
notify pgrst, 'reload schema';

commit;
