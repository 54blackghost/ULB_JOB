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
--   - L'administration peut publier une offre sans fiche entreprise, avec
--     seulement un nom affiché (« EY ») ou aucun (« Entreprise non communiquée »).
--     Elle doit alors indiquer comment postuler (instructions ou lien).
--     Les recruteurs, eux, publient toujours pour leur entreprise.
--   - Une offre peut avoir une image (affiche, visuel), dans le bucket public
--     « job-images ».
--
-- Aucune donnée n'est supprimée. Le fichier peut être exécuté plusieurs fois.
-- ============================================================================

begin;

-- ÉTAPE 1 : NOUVELLE COLONNE --------------------------------------------------
alter table public.jobs add column if not exists apply_instructions text;
alter table public.jobs drop constraint if exists jobs_apply_instructions_check;
alter table public.jobs add constraint jobs_apply_instructions_check
  check (char_length(apply_instructions) <= 3000);

-- Offre sans fiche entreprise : nom affiché facultatif.
alter table public.jobs alter column company_id drop not null;
alter table public.jobs add column if not exists company_name text;
alter table public.jobs drop constraint if exists jobs_company_name_check;
alter table public.jobs add constraint jobs_company_name_check
  check (char_length(btrim(company_name)) between 1 and 160);
-- Sans entreprise, personne ne recevrait les candidatures : il faut un autre chemin.
alter table public.jobs drop constraint if exists jobs_company_or_apply_check;
alter table public.jobs add constraint jobs_company_or_apply_check
  check (company_id is not null or apply_instructions is not null or application_url is not null);

-- Image de l'annonce : uniquement une image envoyée dans notre stockage.
alter table public.jobs add column if not exists image_url text;
alter table public.jobs drop constraint if exists jobs_image_url_check;
alter table public.jobs add constraint jobs_image_url_check
  check (image_url ~ '^https://[^/]+/storage/v1/object/public/job-images/[^/]+/[^/]+$'
         and char_length(image_url) <= 2048);

-- Une offre sans entreprise n'a pas d'entreprise suspendue : elle reste visible.
-- (Les recruteurs ne peuvent pas créer d'offre sans entreprise : la règle
-- « creation offre » exige qu'ils en soient membres.)
create or replace function private.is_company_active(target_company uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select target_company is null or exists (
    select 1 from public.companies where id = target_company and not is_suspended)
$$;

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

-- ÉTAPE 3 : IMAGES DES OFFRES --------------------------------------------------
--   job-images/<id de la personne>/<fichier>   public, 5 Mo
-- Seuls les recruteurs et l'administration envoient des images, dans leur dossier.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('job-images', 'job-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "ulb lit image offre" on storage.objects;
drop policy if exists "ulb ajoute image offre" on storage.objects;
drop policy if exists "ulb supprime image offre" on storage.objects;
create policy "ulb lit image offre" on storage.objects for select to authenticated
  using (bucket_id = 'job-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "ulb ajoute image offre" on storage.objects for insert to authenticated
  with check (bucket_id = 'job-images'
              and (storage.foldername(name))[1] = (select auth.uid())::text
              and ((select private.my_role()) in ('recruiter', 'company') or (select private.is_admin())));
create policy "ulb supprime image offre" on storage.objects for delete to authenticated
  using (bucket_id = 'job-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ÉTAPE 4 : DROITS -----------------------------------------------------------
revoke execute on function private.is_job_open(uuid), private.is_company_active(uuid) from public;
revoke execute on function private.is_job_open(uuid) from anon;
grant execute on function private.is_job_open(uuid) to authenticated;
grant execute on function private.is_company_active(uuid) to anon, authenticated;

commit;

notify pgrst, 'reload schema';
