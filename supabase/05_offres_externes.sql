-- ============================================================================
-- ULB JOB : OFFRES REPRISES D'AILLEURS (« Comment postuler »)
-- ============================================================================
--
-- À exécuter APRÈS 04_premium_starter.sql :
--   Dashboard Supabase > SQL Editor > New query > coller tout > « Run ».
--
-- CE QUI CHANGE
--   Beaucoup d'offres viennent d'autres sources (WhatsApp, Facebook, presse) et
--   se postulent ailleurs : dépôt de dossier, email, agence… Une offre peut
--   maintenant porter ses propres instructions de candidature.
--   Quand elles sont remplies, la base refuse les candidatures sur ULB JOB :
--   personne ne les recevrait.
--
-- Aucune donnée n'est supprimée. Le fichier peut être exécuté plusieurs fois.
-- ============================================================================

begin;

-- ÉTAPE 1 : NOUVELLE COLONNE --------------------------------------------------
alter table public.jobs add column if not exists apply_instructions text;
alter table public.jobs drop constraint if exists jobs_apply_instructions_check;
alter table public.jobs add constraint jobs_apply_instructions_check
  check (char_length(apply_instructions) <= 3000);

-- ÉTAPE 2 : PAS DE CANDIDATURE SUR ULB JOB POUR UNE OFFRE EXTERNE -------------
-- Même règle que le fichier 04, plus la condition sur apply_instructions.
create or replace function private.is_job_open(target_job uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.jobs j
    where j.id = target_job and j.status = 'published'
      and j.application_url is null
      and j.apply_instructions is null
      and (j.deadline is null or j.deadline >= current_date)
      and (not j.is_premium or private.can_open_premium(j.sector))
      and private.is_company_active(j.company_id))
$$;

revoke execute on function private.is_job_open(uuid) from public, anon;
grant execute on function private.is_job_open(uuid) to authenticated;

commit;

notify pgrst, 'reload schema';
