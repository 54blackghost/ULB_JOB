-- ============================================================================
-- ULB JOB : BASE DE DONNÉES COMPLÈTE (SUPABASE / POSTGRESQL)
-- ============================================================================
--
-- COMMENT L'INSTALLER
--   1. Dashboard Supabase > SQL Editor > New query.
--   2. Coller TOUT le contenu de ce fichier, puis cliquer sur « Run ».
--   3. Suivre l'ÉTAPE 19 (tout en bas) pour créer le premier administrateur.
--
-- BON À SAVOIR
--   - Le fichier s'exécute dans une transaction : s'il y a une erreur, RIEN
--     n'est créé et la base reste comme avant.
--   - Il ne contient aucune suppression de données.
--   - Il s'exécute UNE SEULE FOIS. Une deuxième exécution affiche une erreur
--     « already exists », sans rien abîmer. Les évolutions futures se feront
--     dans de nouveaux fichiers.
--
-- SOMMAIRE
--   1.  Types (rôles, statuts)
--   2.  Schéma privé et fonctions utilitaires
--   3.  Comptes : rôles, profils, coordonnées privées
--   4.  Contenu du profil : compétences, expériences, formations...
--   5.  Entreprises et membres
--   6.  Catégories et offres d'emploi
--   7.  Candidatures, notes internes, favoris
--   8.  Notifications et vues de profil
--   9.  Signalements, newsletter, contact, paramètres du site
--   10. Index (rapidité)
--   11. Fonctions de permission
--   12. Création automatique du compte à l'inscription
--   13. Règles métier automatiques (triggers)
--   14. Notifications automatiques
--   15. Fonctions appelées par le site (RPC)
--   16. Sécurité : droits d'accès et politiques RLS
--   17. Stockage des fichiers (photos, logos, portfolio, CV)
--   18. Temps réel et données de départ
--   19. À FAIRE À LA MAIN : premier admin et réglages du dashboard
-- ============================================================================

begin;


-- ============================================================================
-- ÉTAPE 1 : TYPES
-- Listes de valeurs autorisées. La base refuse toute autre valeur.
-- ============================================================================

-- Rôle d'un compte :
--   candidate   : cherche un emploi, postule
--   recruiter   : publie des offres pour une ou plusieurs entreprises
--   company     : compte de l'entreprise elle-même (mêmes droits que recruiter)
--   admin       : modère le site
--   super_admin : admin qui peut aussi attribuer les rôles
create type public.app_role as enum
  ('candidate', 'recruiter', 'company', 'admin', 'super_admin');

-- Rôle d'une personne À L'INTÉRIEUR d'une entreprise :
--   owner     : gère tout, y compris les membres
--   manager   : gère la fiche entreprise et toutes les offres
--   recruiter : gère uniquement les offres qu'il a créées
create type public.company_member_role as enum ('owner', 'manager', 'recruiter');

-- « suspended » est réservé à la modération (admin).
-- « Expirée » n'est pas un statut : cela se déduit de la date limite.
create type public.job_status as enum ('draft', 'published', 'archived', 'suspended');

-- En attente, En cours d'examen, Présélectionné, Accepté, Refusé, Retirée
create type public.application_status as enum
  ('pending', 'reviewing', 'shortlisted', 'accepted', 'rejected', 'withdrawn');


-- ============================================================================
-- ÉTAPE 2 : SCHÉMA PRIVÉ ET FONCTIONS UTILITAIRES
-- Le schéma « private » n'est pas exposé par l'API : les fonctions sensibles
-- y sont rangées pour ne pas être appelables directement depuis le navigateur.
-- ============================================================================

create schema private;
revoke all on schema private from public;

-- Met à jour automatiquement la colonne updated_at à chaque modification.
create function private.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- Transforme « Développeur Frontend » en « developpeur-frontend » (pour les URL).
create function private.slugify(value text)
returns text language sql immutable set search_path = '' as $$
  select trim(both '-' from regexp_replace(
    translate(
      replace(replace(lower(value), 'œ', 'oe'), 'æ', 'ae'),
      'àáâãäåçèéêëìíîïñòóôõöùúûüýÿ',
      'aaaaaaceeeeiiiinooooouuuuyy'),
    '[^a-z0-9]+', '-', 'g'))
$$;


-- ============================================================================
-- ÉTAPE 3 : COMPTES
-- Supabase gère déjà les emails et mots de passe dans auth.users.
-- Ces tables complètent chaque compte. « on delete cascade » : si le compte
-- est supprimé, ses données personnelles le sont aussi.
-- ============================================================================

-- Le rôle est isolé dans sa propre table, que le site ne peut PAS modifier
-- directement : personne ne peut s'attribuer le rôle admin.
create table public.user_roles (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  role         public.app_role not null default 'candidate',
  is_suspended boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Partie VISIBLE du profil professionnel.
create table public.profiles (
  id                uuid primary key references auth.users (id) on delete cascade,
  first_name        text check (char_length(first_name) <= 80),
  last_name         text check (char_length(last_name) <= 80),
  professional_name text check (char_length(professional_name) <= 120),
  avatar_url        text check (avatar_url ~* '^https?://' and char_length(avatar_url) <= 2048),
  headline          text check (char_length(headline) <= 160),   -- titre professionnel
  bio               text check (char_length(bio) <= 3000),       -- présentation
  sector            text check (char_length(sector) <= 120),     -- domaine d'activité
  experience_level  text check (char_length(experience_level) <= 60),
  country           text check (char_length(country) <= 80),
  city              text check (char_length(city) <= 80),
  availability      text not null default 'unspecified'
                    check (availability in ('unspecified', 'immediate', 'within_month', 'open', 'unavailable')),
  website_url       text check (website_url ~* '^https?://' and char_length(website_url) <= 2048),
  linkedin_url      text check (linkedin_url ~* '^https?://' and char_length(linkedin_url) <= 2048),
  github_url        text check (github_url ~* '^https?://' and char_length(github_url) <= 2048),
  -- Le profil est masqué par défaut : c'est l'utilisateur qui choisit
  -- de le rendre visible aux autres membres connectés.
  is_public         boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- Partie PRIVÉE du profil : visible seulement par son propriétaire, les admins
-- et les recruteurs auprès desquels la personne a postulé.
create table public.profile_private (
  user_id       uuid primary key references auth.users (id) on delete cascade,
  contact_email text check (char_length(contact_email) <= 254),
  phone         text check (char_length(phone) <= 30),
  cv_path       text check (char_length(cv_path) <= 500),  -- fichier dans le bucket « cvs »
  job_alerts    boolean not null default true,             -- recevoir les offres correspondantes
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  -- Un CV doit obligatoirement se trouver dans le dossier de son propriétaire.
  check (cv_path is null or starts_with(cv_path, user_id::text || '/'))
);


-- ============================================================================
-- ÉTAPE 4 : CONTENU DU PROFIL
-- ============================================================================

-- Catalogue commun des compétences (« React », « Comptabilité »...).
create table public.skills (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(btrim(name)) between 1 and 80),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
-- Empêche les doublons du type « React » / « react ».
create unique index skills_name_unique on public.skills (lower(btrim(name)));

-- Compétences d'un utilisateur, avec niveau, années et réalisations.
create table public.profile_skills (
  user_id          uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  skill_id         uuid not null references public.skills (id) on delete cascade,
  level            text not null default 'intermediate'
                   check (level in ('beginner', 'intermediate', 'advanced', 'expert')),
  years_experience numeric(4, 1) check (years_experience between 0 and 60),
  achievements     text check (char_length(achievements) <= 1000),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  primary key (user_id, skill_id)
);

create table public.experiences (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title        text not null check (char_length(btrim(title)) between 1 and 160),
  company_name text not null check (char_length(btrim(company_name)) between 1 and 160),
  location     text check (char_length(location) <= 160),
  description  text check (char_length(description) <= 3000),
  start_date   date not null,
  end_date     date,  -- vide = poste actuel
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  check (end_date is null or end_date >= start_date)
);

-- Formations et diplômes.
create table public.education (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  institution text not null check (char_length(btrim(institution)) between 1 and 160),
  degree      text check (char_length(degree) <= 160),
  field       text check (char_length(field) <= 160),
  description text check (char_length(description) <= 2000),
  start_date  date,
  end_date    date,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date)
);

create table public.profile_languages (
  user_id  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  language text not null check (char_length(btrim(language)) between 1 and 60),
  level    text not null default 'professional'
           check (level in ('basic', 'intermediate', 'professional', 'native')),
  primary key (user_id, language)
);

-- Réalisations présentées dans le portfolio.
create table public.portfolios (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title       text not null check (char_length(btrim(title)) between 1 and 160),
  description text check (char_length(description) <= 2000),
  project_url text check (project_url ~* '^https?://' and char_length(project_url) <= 2048),
  image_url   text check (image_url ~* '^https?://' and char_length(image_url) <= 2048),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);


-- ============================================================================
-- ÉTAPE 5 : ENTREPRISES
-- ============================================================================

create table public.companies (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,  -- rempli automatiquement (étape 13)
  name          text not null check (char_length(btrim(name)) between 2 and 160),
  logo_url      text check (logo_url ~* '^https?://' and char_length(logo_url) <= 2048),
  description   text check (char_length(description) <= 5000),
  activities    text check (char_length(activities) <= 5000),
  sector        text check (char_length(sector) <= 120),
  size          text check (size in ('1-10', '11-50', '51-200', '201-500', '500+')),
  country       text check (char_length(country) <= 80),
  city          text check (char_length(city) <= 80),
  address       text check (char_length(address) <= 250),
  website_url   text check (website_url ~* '^https?://' and char_length(website_url) <= 2048),
  contact_email text check (char_length(contact_email) <= 254),
  contact_phone text check (char_length(contact_phone) <= 30),
  is_verified   boolean not null default false,  -- réservé aux admins
  is_suspended  boolean not null default false,  -- réservé aux admins
  created_by    uuid default auth.uid() references auth.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Qui travaille pour quelle entreprise, et avec quels droits.
create table public.company_members (
  company_id uuid not null references public.companies (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  role       public.company_member_role not null default 'recruiter',
  created_at timestamptz not null default now(),
  primary key (company_id, user_id)
);


-- ============================================================================
-- ÉTAPE 6 : CATÉGORIES ET OFFRES D'EMPLOI
-- ============================================================================

create table public.job_categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique check (char_length(btrim(name)) between 2 and 80),
  slug       text not null unique,  -- rempli automatiquement (étape 13)
  position   int not null default 0,
  created_at timestamptz not null default now()
);

-- « on delete restrict » : une entreprise ou une catégorie qui a encore des
-- offres ne peut pas être supprimée par accident.
create table public.jobs (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique,  -- rempli automatiquement (étape 13)
  company_id        uuid not null references public.companies (id) on delete restrict,
  category_id       uuid not null references public.job_categories (id) on delete restrict,
  created_by        uuid default auth.uid() references auth.users (id) on delete set null,
  title             text not null check (char_length(btrim(title)) between 3 and 160),
  short_description text not null check (char_length(btrim(short_description)) between 10 and 400),
  description       text not null check (char_length(btrim(description)) between 20 and 20000),
  responsibilities  text[] not null default '{}',  -- missions
  requirements      text[] not null default '{}',  -- qualifications requises
  required_skills   text[] not null default '{}',  -- compétences recherchées
  benefits          text check (char_length(benefits) <= 5000),
  country           text not null check (char_length(country) <= 80),
  city              text not null check (char_length(city) <= 80),
  address           text check (char_length(address) <= 250),
  -- Mêmes libellés que dans le formulaire existant du site.
  location_type     text not null default 'Sur site'
                    check (location_type in ('Sur site', 'À distance', 'Hybride')),
  contract_type     text not null
                    check (contract_type in ('CDI', 'CDD', 'Stage', 'Freelance', 'Mission', 'Temps partiel')),
  experience_level  text check (char_length(experience_level) <= 60),
  salary_min        numeric(14, 2) check (salary_min >= 0),
  salary_max        numeric(14, 2) check (salary_max >= 0),
  currency          text not null default 'XAF' check (currency ~ '^[A-Z]{3}$'),
  -- Facultatif : si ce lien est vide, la candidature se fait sur ULB JOB.
  application_url   text check (application_url ~* '^https?://' and char_length(application_url) <= 2048),
  contact_email     text check (char_length(contact_email) <= 254),
  deadline          date,
  status            public.job_status not null default 'draft',
  is_featured       boolean not null default false,  -- « à la une », réservé aux admins
  is_urgent         boolean not null default false,
  published_at      timestamptz,  -- rempli à la première publication
  -- Colonne calculée servant à la recherche par mots-clés.
  search_vector     tsvector generated always as (
    to_tsvector('french'::regconfig, title || ' ' || short_description || ' ' || description || ' ' || city)
  ) stored,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  check (salary_min is null or salary_max is null or salary_max >= salary_min)
);


-- ============================================================================
-- ÉTAPE 7 : CANDIDATURES, NOTES INTERNES, FAVORIS
-- ============================================================================

-- Une offre ayant reçu des candidatures ne peut pas être supprimée (restrict) :
-- il faut l'archiver, pour que les candidats gardent leur historique.
create table public.applications (
  id           uuid primary key default gen_random_uuid(),
  job_id       uuid not null references public.jobs (id) on delete restrict,
  candidate_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  cover_letter text check (char_length(cover_letter) <= 5000),
  cv_path      text check (char_length(cv_path) <= 500),
  status       public.application_status not null default 'pending',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  -- Empêche de postuler deux fois à la même offre.
  unique (job_id, candidate_id),
  -- Empêche de joindre le CV de quelqu'un d'autre.
  check (cv_path is null or starts_with(cv_path, candidate_id::text || '/'))
);

-- Notes internes des recruteurs. Table séparée : le candidat ne les voit jamais.
create table public.application_notes (
  id             uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  author_id      uuid default auth.uid() references auth.users (id) on delete set null,
  body           text not null check (char_length(btrim(body)) between 1 and 3000),
  created_at     timestamptz not null default now()
);

create table public.saved_jobs (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  job_id     uuid not null references public.jobs (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, job_id)
);


-- ============================================================================
-- ÉTAPE 8 : NOTIFICATIONS ET VUES DE PROFIL
-- Une messagerie pourra être ajoutée plus tard en s'appuyant sur
-- applications (qui relie déjà candidat et recruteur), sans rien modifier ici.
-- ============================================================================

-- Créées uniquement par la base (étape 14), jamais par le navigateur.
create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  type       text not null,
  title      text not null,
  body       text,
  link       text,         -- page du site à ouvrir
  read_at    timestamptz,  -- vide = non lue
  created_at timestamptz not null default now()
);

-- Au maximum une vue par visiteur et par jour, pour un compteur honnête.
create table public.profile_views (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  viewer_id  uuid not null references auth.users (id) on delete cascade,
  viewed_on  date not null default current_date,
  primary key (profile_id, viewer_id, viewed_on)
);


-- ============================================================================
-- ÉTAPE 9 : SIGNALEMENTS, NEWSLETTER, CONTACT, PARAMÈTRES
-- ============================================================================

create table public.reports (
  id          uuid primary key default gen_random_uuid(),
  reporter_id uuid default auth.uid() references auth.users (id) on delete set null,
  target_type text not null check (target_type in ('job', 'company', 'profile')),
  target_id   uuid not null,
  reason      text not null check (char_length(btrim(reason)) between 3 and 160),
  details     text check (char_length(details) <= 3000),
  status      text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.newsletter_subscribers (
  id         uuid primary key default gen_random_uuid(),
  email      text not null unique check (char_length(email) <= 254),
  created_at timestamptz not null default now()
);

create table public.contact_messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(btrim(name)) between 1 and 120),
  email      text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 254),
  subject    text not null check (char_length(btrim(subject)) between 1 and 160),
  message    text not null check (char_length(btrim(message)) between 1 and 5000),
  is_handled boolean not null default false,
  created_at timestamptz not null default now()
);

-- Table d'une seule ligne : les paramètres publics du site.
create table public.site_settings (
  id             boolean primary key default true check (id),
  contact_email  text,
  whatsapp_url   text check (whatsapp_url ~* '^https?://'),
  linkedin_url   text check (linkedin_url ~* '^https?://'),
  cv_builder_url text check (cv_builder_url ~* '^https?://'),
  updated_at     timestamptz not null default now()
);


-- ============================================================================
-- ÉTAPE 10 : INDEX
-- Gardent le site rapide quand le nombre de lignes augmente.
-- ============================================================================

create index user_roles_role_idx          on public.user_roles (role);
create index skills_created_by_idx        on public.skills (created_by);
create index profile_skills_skill_idx     on public.profile_skills (skill_id);
create index experiences_user_idx         on public.experiences (user_id, start_date desc);
create index education_user_idx           on public.education (user_id);
create index portfolios_user_idx          on public.portfolios (user_id);
create index companies_created_by_idx     on public.companies (created_by);
create index company_members_user_idx     on public.company_members (user_id);
create index jobs_status_published_idx    on public.jobs (status, published_at desc);
create index jobs_company_idx             on public.jobs (company_id);
create index jobs_category_idx            on public.jobs (category_id);
create index jobs_created_by_idx          on public.jobs (created_by);
create index jobs_location_idx            on public.jobs (country, city);
create index jobs_search_idx              on public.jobs using gin (search_vector);
create index jobs_skills_idx              on public.jobs using gin (required_skills);
create index applications_candidate_idx   on public.applications (candidate_id, created_at desc);
create index applications_cv_idx          on public.applications (cv_path);
create index application_notes_app_idx    on public.application_notes (application_id);
create index application_notes_author_idx on public.application_notes (author_id);
create index saved_jobs_job_idx           on public.saved_jobs (job_id);
create index notifications_user_idx       on public.notifications (user_id, created_at desc);
create index profile_views_viewer_idx     on public.profile_views (viewer_id);
create index reports_status_idx           on public.reports (status, created_at desc);
create index reports_reporter_idx         on public.reports (reporter_id);


-- ============================================================================
-- ÉTAPE 11 : FONCTIONS DE PERMISSION
-- Répondent à « cette personne a-t-elle le droit ? ». Elles sont utilisées par
-- les politiques RLS de l'étape 16.
-- « security definer » leur permet de lire les tables nécessaires ; elles ne
-- parlent que de l'utilisateur connecté (auth.uid()).
-- ============================================================================

-- Rôle de l'utilisateur connecté (vide si non connecté ou suspendu).
create function private.my_role()
returns public.app_role language sql stable security definer set search_path = '' as $$
  select role from public.user_roles
  where user_id = (select auth.uid()) and not is_suspended
$$;

create function private.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(private.my_role() in ('admin', 'super_admin'), false)
$$;

-- Est-il membre (non suspendu) de cette entreprise ?
create function private.is_company_member(target_company uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.my_role() is not null and exists (
    select 1 from public.company_members
    where company_id = target_company and user_id = (select auth.uid()))
$$;

-- Peut-il modifier la fiche entreprise et toutes ses offres ?
create function private.can_manage_company(target_company uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.my_role() is not null and exists (
    select 1 from public.company_members
    where company_id = target_company and user_id = (select auth.uid())
      and role in ('owner', 'manager'))
$$;

create function private.is_company_owner(target_company uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.my_role() is not null and exists (
    select 1 from public.company_members
    where company_id = target_company and user_id = (select auth.uid())
      and role = 'owner')
$$;

create function private.is_company_active(target_company uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.companies where id = target_company and not is_suspended)
$$;

-- Peut-il gérer cette offre et ses candidatures ?
-- Oui s'il est owner/manager, ou s'il est membre ET auteur de l'offre.
create function private.can_manage_job(target_job uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.jobs j
    where j.id = target_job
      and (private.can_manage_company(j.company_id)
           or (j.created_by = (select auth.uid()) and private.is_company_member(j.company_id))))
$$;

-- L'offre accepte-t-elle encore des candidatures internes ?
create function private.is_job_open(target_job uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.jobs j
    where j.id = target_job and j.status = 'published'
      and j.application_url is null
      and (j.deadline is null or j.deadline >= current_date)
      and private.is_company_active(j.company_id))
$$;

create function private.has_applied(target_job uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.applications
    where job_id = target_job and candidate_id = (select auth.uid()))
$$;

-- Cette personne a-t-elle postulé à une offre que je gère ?
create function private.is_my_applicant(target_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.applications a
    where a.candidate_id = target_user and a.status <> 'withdrawn'
      and private.can_manage_job(a.job_id))
$$;

-- Peut-il voir les informations PRIVÉES (téléphone, email, CV) ?
create function private.can_view_private(target_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select target_user = (select auth.uid())
      or private.is_admin()
      or private.is_my_applicant(target_user)
$$;

-- Peut-il voir le profil professionnel ?
create function private.can_view_profile(target_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.can_view_private(target_user)
      or exists (
        select 1 from public.profiles p
        join public.user_roles r on r.user_id = p.id
        where p.id = target_user and p.is_public and not r.is_suspended)
$$;

create function private.can_manage_application(target_application uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.applications a
    where a.id = target_application and private.can_manage_job(a.job_id))
$$;

-- Le recruteur ne lit que les CV joints à une candidature qu'il gère.
create function private.can_read_cv(file_path text)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_admin() or exists (
    select 1 from public.applications a
    where a.cv_path = file_path and a.status <> 'withdrawn'
      and private.can_manage_job(a.job_id))
$$;

-- Le dossier d'un logo porte l'identifiant de l'entreprise.
create function private.can_manage_company_folder(folder text)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_admin() or exists (
    select 1 from public.companies c
    where c.id::text = folder and private.can_manage_company(c.id))
$$;


-- ============================================================================
-- ÉTAPE 12 : CRÉATION AUTOMATIQUE DU COMPTE À L'INSCRIPTION
-- À chaque inscription (email ou Google), crée le rôle et le profil.
-- ============================================================================

create function private.create_account(account_id uuid, account_email text, meta jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  requested text := meta ->> 'role';
  avatar    text := coalesce(meta ->> 'avatar_url', meta ->> 'picture');
begin
  -- Le rôle demandé vient du navigateur : on n'accepte QUE ces trois valeurs.
  -- Toute autre demande (« admin » par exemple) devient « candidate ».
  insert into public.user_roles (user_id, role)
  values (account_id,
          case when requested in ('candidate', 'recruiter', 'company')
               then requested::public.app_role
               else 'candidate'::public.app_role end)
  on conflict (user_id) do nothing;

  insert into public.profiles (id, first_name, last_name, professional_name, avatar_url)
  values (account_id,
          left(coalesce(meta ->> 'first_name', meta ->> 'given_name'), 80),
          left(coalesce(meta ->> 'last_name', meta ->> 'family_name'), 80),
          left(coalesce(meta ->> 'full_name', meta ->> 'name'), 120),
          case when avatar ~* '^https?://' and char_length(avatar) <= 2048 then avatar end)
  on conflict (id) do nothing;

  insert into public.profile_private (user_id, contact_email)
  values (account_id, left(account_email, 254))
  on conflict (user_id) do nothing;
end $$;

create function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.create_account(new.id, new.email, coalesce(new.raw_user_meta_data, '{}'::jsonb));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Rattrapage : crée aussi le profil des comptes déjà inscrits avant ce script.
select private.create_account(id, email, coalesce(raw_user_meta_data, '{}'::jsonb))
from auth.users;


-- ============================================================================
-- ÉTAPE 13 : RÈGLES MÉTIER AUTOMATIQUES
-- Ces contrôles s'appliquent même si quelqu'un contourne le site et appelle
-- directement l'API. « auth.uid() is null » correspond au SQL Editor et au
-- serveur, qui ne sont pas limités.
-- ============================================================================

-- Dates de modification automatiques.
create trigger set_updated_at before update on public.user_roles      for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.profiles        for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.profile_private for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.profile_skills  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.experiences     for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.education       for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.portfolios      for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.companies       for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.jobs            for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.applications    for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.reports         for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.site_settings   for each row execute function private.set_updated_at();

-- Catégories : crée l'adresse (slug) à partir du nom.
create function private.before_category_write()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.slug := private.slugify(new.name);
  return new;
end $$;
create trigger before_category_write before insert or update on public.job_categories
  for each row execute function private.before_category_write();

-- Entreprises : crée le slug et protège les champs réservés aux admins.
create function private.before_company_write()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.slug := private.slugify(new.name) || '-' || left(new.id::text, 8);
  else
    new.slug := old.slug;  -- l'adresse publique ne change jamais
  end if;

  if auth.uid() is null or private.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.is_verified := false;
    new.is_suspended := false;
  elsif (new.is_verified, new.is_suspended, new.created_by)
        is distinct from (old.is_verified, old.is_suspended, old.created_by) then
    raise exception 'Ces informations sont réservées à l''administration.' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger before_company_write before insert or update on public.companies
  for each row execute function private.before_company_write();

-- Le créateur d'une entreprise en devient automatiquement propriétaire.
create function private.after_company_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.created_by is not null then
    insert into public.company_members (company_id, user_id, role)
    values (new.id, new.created_by, 'owner');
  end if;
  return new;
end $$;
create trigger after_company_insert after insert on public.companies
  for each row execute function private.after_company_insert();

-- Une entreprise doit toujours garder au moins un propriétaire.
-- (La règle ne bloque pas la suppression d'un compte ou d'une entreprise.)
create function private.protect_last_owner()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and (new.company_id, new.user_id) is distinct from (old.company_id, old.user_id) then
    raise exception 'Un membre ne peut pas être transféré.' using errcode = '42501';
  end if;
  if old.role = 'owner'
     and (tg_op = 'DELETE' or new.role <> 'owner')
     and exists (select 1 from public.companies where id = old.company_id)
     and exists (select 1 from auth.users where id = old.user_id)
     and not exists (
       select 1 from public.company_members
       where company_id = old.company_id and role = 'owner' and user_id <> old.user_id)
  then
    raise exception 'L''entreprise doit garder au moins un propriétaire.' using errcode = 'P0001';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger protect_last_owner before update or delete on public.company_members
  for each row execute function private.protect_last_owner();

-- Offres : slug, date de publication et champs réservés aux admins.
create function private.before_job_write()
returns trigger language plpgsql set search_path = '' as $$
declare
  unrestricted boolean := auth.uid() is null or private.is_admin();
begin
  if tg_op = 'INSERT' then
    new.slug := private.slugify(new.title) || '-' || left(new.id::text, 8);
    if not unrestricted then
      new.is_featured := false;
      new.published_at := null;
      if new.status = 'suspended' then
        raise exception 'Statut réservé à l''administration.' using errcode = '42501';
      end if;
    end if;
  else
    new.slug := old.slug;
    if not unrestricted then
      if (new.is_featured, new.company_id, new.created_by, new.published_at)
         is distinct from (old.is_featured, old.company_id, old.created_by, old.published_at) then
        raise exception 'Ces informations sont réservées à l''administration.' using errcode = '42501';
      end if;
      -- Une offre suspendue par la modération ne peut pas être republiée.
      if new.status <> old.status and 'suspended' in (new.status, old.status) then
        raise exception 'Statut réservé à l''administration.' using errcode = '42501';
      end if;
    end if;
  end if;

  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end $$;
create trigger before_job_write before insert or update on public.jobs
  for each row execute function private.before_job_write();

-- Candidatures : qui peut changer quoi.
create function private.before_application_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if (new.job_id, new.candidate_id, new.created_at)
     is distinct from (old.job_id, old.candidate_id, old.created_at) then
    raise exception 'Cette candidature ne peut pas être transférée.' using errcode = '42501';
  end if;

  if old.candidate_id = auth.uid() then
    -- CANDIDAT : peut retirer sa candidature tant qu'aucune décision n'est prise,
    -- la renvoyer si l'offre est encore ouverte, et corriger ses documents
    -- tant qu'elle est en attente.
    if new.status <> old.status
       and not (new.status = 'withdrawn' and old.status in ('pending', 'reviewing', 'shortlisted'))
       and not (new.status = 'pending' and old.status = 'withdrawn' and private.is_job_open(old.job_id)) then
      raise exception 'Ce changement de statut n''est pas autorisé.' using errcode = '42501';
    end if;
    if (new.cover_letter, new.cv_path) is distinct from (old.cover_letter, old.cv_path)
       and old.status not in ('pending', 'withdrawn') then
      raise exception 'La candidature est déjà en cours d''examen.' using errcode = '42501';
    end if;
  else
    -- RECRUTEUR : ne peut changer que le statut, sauf si le candidat s'est retiré.
    if (new.cover_letter, new.cv_path) is distinct from (old.cover_letter, old.cv_path) then
      raise exception 'Seul le candidat peut modifier ses documents.' using errcode = '42501';
    end if;
    if new.status <> old.status and 'withdrawn' in (new.status, old.status) then
      raise exception 'Seul le candidat peut retirer ou renvoyer sa candidature.' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger before_application_update before update on public.applications
  for each row execute function private.before_application_update();


-- ============================================================================
-- ÉTAPE 14 : NOTIFICATIONS AUTOMATIQUES
-- ============================================================================

-- Nouvelle candidature ou retrait : prévient les recruteurs concernés.
-- Changement de statut : prévient le candidat.
create function private.notify_application()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  job public.jobs;
begin
  select * into job from public.jobs where id = new.job_id;

  if tg_op = 'INSERT' or (new.status <> old.status and 'withdrawn' in (new.status, old.status)) then
    insert into public.notifications (user_id, type, title, body, link)
    select m.user_id,
           case when new.status = 'withdrawn' then 'application_withdrawn' else 'application_received' end,
           case when new.status = 'withdrawn' then 'Candidature retirée' else 'Nouvelle candidature' end,
           job.title,
           '/recruiter/jobs/' || job.id || '/applications'
    from public.company_members m
    where m.company_id = job.company_id
      and (m.role in ('owner', 'manager') or m.user_id = job.created_by);

  elsif new.status <> old.status then
    insert into public.notifications (user_id, type, title, body, link)
    values (new.candidate_id, 'application_status',
            case new.status
              when 'reviewing'   then 'Ta candidature est en cours d''examen'
              when 'shortlisted' then 'Tu es présélectionné(e)'
              when 'accepted'    then 'Ta candidature est acceptée'
              when 'rejected'    then 'Ta candidature n''a pas été retenue'
              else 'Ta candidature est en attente'
            end,
            job.title, '/account/applications');
  end if;
  return new;
end $$;
create trigger notify_application after insert or update of status on public.applications
  for each row execute function private.notify_application();

-- Première publication d'une offre : prévient les candidats qui possèdent au
-- moins une des compétences recherchées et ont laissé les alertes activées.
-- Limité à 1000 personnes par offre pour garder la publication rapide.
create function private.notify_matching_candidates()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.published_at is null) then
    insert into public.notifications (user_id, type, title, body, link)
    select r.user_id, 'job_match', 'Une offre correspond à tes compétences',
           new.title, '/jobs/' || new.slug
    from public.user_roles r
    join public.profile_private pp on pp.user_id = r.user_id and pp.job_alerts
    where r.role = 'candidate' and not r.is_suspended
      and exists (
        select 1 from public.profile_skills ps
        join public.skills s on s.id = ps.skill_id
        where ps.user_id = r.user_id
          and lower(btrim(s.name)) in (select lower(btrim(x)) from unnest(new.required_skills) as x))
    limit 1000;
  end if;
  return new;
end $$;
create trigger notify_matching_candidates after insert or update of status on public.jobs
  for each row execute function private.notify_matching_candidates();

-- Message de bienvenue invitant à compléter le profil.
create function private.notify_welcome()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (user_id, type, title, body, link)
  values (new.id, 'profile', 'Bienvenue sur ULB JOB',
          'Complète ton profil pour gagner en visibilité.', '/account/profile');
  return new;
end $$;
create trigger notify_welcome after insert on public.profiles
  for each row execute function private.notify_welcome();


-- ============================================================================
-- ÉTAPE 15 : FONCTIONS APPELÉES PAR LE SITE
-- Utilisation côté React : supabase.rpc('nom_de_la_fonction', { ... })
-- Les fonctions publiques sont de simples portes d'entrée ; le travail
-- sensible est fait dans « private », après vérification des droits.
-- ============================================================================

-- A. COMPTEUR VENDEUR ---------------------------------------------------------
-- Renvoie la complétude (sur 100), le détail des points, le score de
-- visibilité (sur 100) et les chiffres du tableau de bord.
-- Le score de visibilité est indicatif : il ne garantit jamais une embauche.
create function private.profile_dashboard()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  uid          uuid := auth.uid();
  p            public.profiles;
  pp           public.profile_private;
  skills_n     int;
  exp_n        int;
  exp_detailed int;
  edu_n        int;
  folio_n      int;
  apps_n       int;
  views_n      int;
  saved_n      int;
  active       boolean;
  details      jsonb;
  completion   int;
  visibility   int;
begin
  if uid is null then
    raise exception 'Connexion requise.' using errcode = '42501';
  end if;

  select * into p  from public.profiles where id = uid;
  select * into pp from public.profile_private where user_id = uid;
  select count(*) into skills_n from public.profile_skills where user_id = uid;
  select count(*), count(*) filter (where char_length(description) >= 80)
    into exp_n, exp_detailed from public.experiences where user_id = uid;
  select count(*) into edu_n   from public.education where user_id = uid;
  select count(*) into folio_n from public.portfolios where user_id = uid;
  select count(*) into apps_n  from public.applications where candidate_id = uid;
  select count(*) into views_n from public.profile_views where profile_id = uid;
  select count(*) into saved_n from public.saved_jobs where user_id = uid;

  -- Complétude : barème du cahier des charges, total 100.
  details := jsonb_build_object(
    'photo',      case when p.avatar_url is not null then 10 else 0 end,
    'bio',        case when btrim(coalesce(p.bio, '')) <> '' then 10 else 0 end,
    'headline',   case when btrim(coalesce(p.headline, '')) <> '' then 10 else 0 end,
    'skills',     case when skills_n > 0 then 20 else 0 end,
    'experience', case when exp_n > 0 then 15 else 0 end,
    'education',  case when edu_n > 0 then 10 else 0 end,
    'portfolio',  case when folio_n > 0 then 10 else 0 end,
    'cv',         case when pp.cv_path is not null then 10 else 0 end,
    'contact',    case when btrim(coalesce(pp.phone, '')) <> '' then 5 else 0 end);
  select sum(value::int) into completion from jsonb_each_text(details);

  -- Activité : profil modifié ou candidature envoyée depuis moins de 30 jours.
  active := p.updated_at > now() - interval '30 days'
    or exists (select 1 from public.applications
               where candidate_id = uid and created_at > now() - interval '30 days');

  -- Visibilité : complétude 40, qualité 20, portfolio 10, compétences 15, activité 15.
  visibility := round(completion * 0.4)
    + case when char_length(coalesce(p.bio, '')) >= 150 then 10 else 0 end
    + case when exp_detailed > 0 then 10 else 0 end
    + case when folio_n > 0 then 10 else 0 end
    + least(skills_n, 5) * 3
    + case when active then 15 else 0 end;

  return jsonb_build_object(
    'completion', completion, 'completion_details', details, 'visibility', visibility,
    'skills_count', skills_n, 'applications_count', apps_n,
    'views_count', views_n, 'saved_jobs_count', saved_n);
end $$;

create function public.get_my_dashboard()
returns jsonb language sql stable set search_path = '' as $$
  select private.profile_dashboard()
$$;

-- B. TYPE DE COMPTE -----------------------------------------------------------
-- Permet de choisir candidat / recruteur / entreprise (utile après une
-- inscription Google). Impossible de devenir admin par ce chemin.
create function private.set_account_type(new_role public.app_role)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if new_role not in ('candidate', 'recruiter', 'company')
     or coalesce(private.my_role() not in ('candidate', 'recruiter', 'company'), true) then
    raise exception 'Ce changement de rôle n''est pas autorisé.' using errcode = '42501';
  end if;
  update public.user_roles set role = new_role where user_id = auth.uid();
end $$;

create function public.set_my_account_type(new_role public.app_role)
returns void language sql set search_path = '' as $$
  select private.set_account_type(new_role)
$$;

-- C. VUE DE PROFIL ------------------------------------------------------------
create function private.record_view(target_profile uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or target_profile = auth.uid()
     or not private.can_view_profile(target_profile) then
    return;
  end if;
  insert into public.profile_views (profile_id, viewer_id)
  values (target_profile, auth.uid())
  on conflict do nothing;
end $$;

create function public.record_profile_view(target_profile uuid)
returns void language sql set search_path = '' as $$
  select private.record_view(target_profile)
$$;

-- D. NEWSLETTER ---------------------------------------------------------------
-- Ne révèle pas si une adresse est déjà inscrite.
create function private.subscribe_newsletter(subscriber_email text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  clean text := lower(btrim(subscriber_email));
begin
  if clean is null or char_length(clean) > 254 or clean !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Adresse email invalide.' using errcode = '22023';
  end if;
  insert into public.newsletter_subscribers (email) values (clean) on conflict do nothing;
end $$;

create function public.subscribe_newsletter(subscriber_email text)
returns void language sql set search_path = '' as $$
  select private.subscribe_newsletter(subscriber_email)
$$;

-- E. ADMINISTRATION -----------------------------------------------------------
-- Liste des comptes, 50 par page (admins uniquement).
create function private.list_accounts(page int, search text)
returns table (id uuid, email text, confirmed boolean, role public.app_role,
               is_suspended boolean, created_at timestamptz, total bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'Accès réservé à l''administration.' using errcode = '42501';
  end if;
  return query
    select u.id, u.email::text, u.email_confirmed_at is not null, r.role,
           r.is_suspended, u.created_at, count(*) over ()
    from auth.users u
    join public.user_roles r on r.user_id = u.id
    where search is null or btrim(search) = ''
       or position(lower(btrim(search)) in lower(u.email::text)) > 0
    order by u.created_at desc, u.id
    limit 50 offset (greatest(page, 1) - 1) * 50;
end $$;

create function public.admin_list_accounts(page int default 1, search text default null)
returns table (id uuid, email text, confirmed boolean, role public.app_role,
               is_suspended boolean, created_at timestamptz, total bigint)
language sql stable set search_path = '' as $$
  select * from private.list_accounts(page, search)
$$;

-- Attribution d'un rôle (super_admin uniquement, jamais sur soi-même).
create function private.set_user_role(target_user uuid, new_role public.app_role)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if private.my_role() is distinct from 'super_admin' or target_user = auth.uid() then
    raise exception 'Accès réservé aux super-administrateurs.' using errcode = '42501';
  end if;
  update public.user_roles set role = new_role where user_id = target_user;
  if not found then
    raise exception 'Compte introuvable.' using errcode = 'P0002';
  end if;
end $$;

create function public.admin_set_user_role(target_user uuid, new_role public.app_role)
returns void language sql set search_path = '' as $$
  select private.set_user_role(target_user, new_role)
$$;

-- Suspension d'un compte. Un admin ne peut pas suspendre un autre admin.
create function private.set_user_suspended(target_user uuid, suspended boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  target_role public.app_role;
begin
  select role into target_role from public.user_roles where user_id = target_user;
  if not private.is_admin() or target_user = auth.uid()
     or (target_role in ('admin', 'super_admin') and private.my_role() <> 'super_admin') then
    raise exception 'Action non autorisée.' using errcode = '42501';
  end if;
  update public.user_roles set is_suspended = suspended where user_id = target_user;
  if not found then
    raise exception 'Compte introuvable.' using errcode = 'P0002';
  end if;
end $$;

create function public.admin_set_user_suspended(target_user uuid, suspended boolean)
returns void language sql set search_path = '' as $$
  select private.set_user_suspended(target_user, suspended)
$$;

-- Chiffres globaux du tableau de bord administrateur.
create function private.global_stats()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'Accès réservé à l''administration.' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'users',          (select count(*) from public.user_roles),
    'candidates',     (select count(*) from public.user_roles where role = 'candidate'),
    'recruiters',     (select count(*) from public.user_roles where role in ('recruiter', 'company')),
    'companies',      (select count(*) from public.companies),
    'jobs',           (select count(*) from public.jobs),
    'jobs_published', (select count(*) from public.jobs where status = 'published'),
    'applications',   (select count(*) from public.applications),
    'reports_open',   (select count(*) from public.reports where status = 'open'),
    'subscribers',    (select count(*) from public.newsletter_subscribers));
end $$;

create function public.admin_get_stats()
returns jsonb language sql stable set search_path = '' as $$
  select private.global_stats()
$$;


-- ============================================================================
-- ÉTAPE 16 : SÉCURITÉ
-- Deux barrières se cumulent :
--   1. GRANT : quelles ACTIONS sont possibles sur une table.
--   2. RLS   : quelles LIGNES sont concernées.
-- « anon » = visiteur non connecté ; « authenticated » = membre connecté.
-- ============================================================================

-- 16.1 On retire tous les droits, puis on n'accorde que le nécessaire.
revoke all on all tables    in schema public  from anon, authenticated;
revoke all on all functions in schema public  from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;

-- 16.2 Active RLS partout : sans politique, une table est totalement fermée.
alter table public.user_roles             enable row level security;
alter table public.profiles               enable row level security;
alter table public.profile_private        enable row level security;
alter table public.skills                 enable row level security;
alter table public.profile_skills         enable row level security;
alter table public.experiences            enable row level security;
alter table public.education              enable row level security;
alter table public.profile_languages      enable row level security;
alter table public.portfolios             enable row level security;
alter table public.companies              enable row level security;
alter table public.company_members        enable row level security;
alter table public.job_categories         enable row level security;
alter table public.jobs                   enable row level security;
alter table public.applications           enable row level security;
alter table public.application_notes      enable row level security;
alter table public.saved_jobs             enable row level security;
alter table public.notifications          enable row level security;
alter table public.profile_views          enable row level security;
alter table public.reports                enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.contact_messages       enable row level security;
alter table public.site_settings          enable row level security;

-- 16.3 Droits du serveur (clé secrète, JAMAIS utilisée dans le navigateur).
grant usage on schema private to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant execute on all functions in schema public, private to service_role;

-- 16.4 Droits des visiteurs non connectés.
grant select on public.jobs, public.job_categories, public.companies, public.skills, public.site_settings to anon;
grant insert (name, email, subject, message) on public.contact_messages to anon;

-- 16.5 Droits des membres connectés.
grant select on public.user_roles to authenticated;
grant select, update on public.profiles, public.profile_private to authenticated;
grant select, insert, update, delete on public.skills, public.job_categories to authenticated;
grant select, insert, update, delete on public.profile_skills, public.experiences, public.education,
  public.profile_languages, public.portfolios to authenticated;
grant select, insert, update, delete on public.companies, public.company_members, public.jobs to authenticated;
grant select, insert, update on public.applications to authenticated;
grant select, insert, delete on public.application_notes, public.saved_jobs to authenticated;
grant select, delete on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;  -- marquer comme lue, rien d'autre
grant select on public.reports to authenticated;
grant insert (target_type, target_id, reason, details) on public.reports to authenticated;
grant update (status) on public.reports to authenticated;
grant select, delete on public.newsletter_subscribers to authenticated;
grant select, delete on public.contact_messages to authenticated;
grant insert (name, email, subject, message) on public.contact_messages to authenticated;
grant update (is_handled) on public.contact_messages to authenticated;
grant select, update on public.site_settings to authenticated;
-- profile_views : aucun accès direct, tout passe par les fonctions.

-- 16.6 Fonctions utilisables.
grant execute on function private.is_admin(), private.is_company_active(uuid) to anon, authenticated;
grant execute on function
  private.my_role(), private.is_company_member(uuid), private.can_manage_company(uuid),
  private.is_company_owner(uuid), private.can_manage_job(uuid), private.is_job_open(uuid),
  private.has_applied(uuid), private.can_view_private(uuid), private.can_view_profile(uuid),
  private.can_manage_application(uuid), private.can_read_cv(text), private.can_manage_company_folder(text),
  private.slugify(text)
  to authenticated;
grant execute on function public.subscribe_newsletter(text), private.subscribe_newsletter(text) to anon, authenticated;
grant execute on function
  public.get_my_dashboard(), private.profile_dashboard(),
  public.set_my_account_type(public.app_role), private.set_account_type(public.app_role),
  public.record_profile_view(uuid), private.record_view(uuid),
  public.admin_list_accounts(int, text), private.list_accounts(int, text),
  public.admin_set_user_role(uuid, public.app_role), private.set_user_role(uuid, public.app_role),
  public.admin_set_user_suspended(uuid, boolean), private.set_user_suspended(uuid, boolean),
  public.admin_get_stats(), private.global_stats()
  to authenticated;

-- 16.7 POLITIQUES RLS
-- « using » : lignes visibles ou modifiables. « with check » : lignes acceptées.

-- Rôles : chacun lit le sien, les admins lisent tout. Aucune écriture directe.
create policy "lecture de son role" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

-- Profils : lecture selon la visibilité, modification par soi-même seulement.
create policy "lecture profil" on public.profiles for select to authenticated
  using (private.can_view_profile(id));
create policy "modification de son profil" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "lecture infos privees" on public.profile_private for select to authenticated
  using (private.can_view_private(user_id));
create policy "modification de ses infos privees" on public.profile_private for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Catalogue de compétences : lecture libre, ajout par les membres, gestion admin.
create policy "lecture competences" on public.skills for select to anon, authenticated using (true);
create policy "ajout competence" on public.skills for insert to authenticated
  with check (created_by = (select auth.uid()) and (select private.my_role()) is not null);
create policy "admin modifie competence" on public.skills for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin supprime competence" on public.skills for delete to authenticated
  using ((select private.is_admin()));

-- Contenu du profil : visible avec le profil, géré par son propriétaire.
create policy "lecture" on public.profile_skills for select to authenticated using (private.can_view_profile(user_id));
create policy "ajout" on public.profile_skills for insert to authenticated with check (user_id = (select auth.uid()));
create policy "modification" on public.profile_skills for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "suppression" on public.profile_skills for delete to authenticated using (user_id = (select auth.uid()));

create policy "lecture" on public.experiences for select to authenticated using (private.can_view_profile(user_id));
create policy "ajout" on public.experiences for insert to authenticated with check (user_id = (select auth.uid()));
create policy "modification" on public.experiences for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "suppression" on public.experiences for delete to authenticated using (user_id = (select auth.uid()));

create policy "lecture" on public.education for select to authenticated using (private.can_view_profile(user_id));
create policy "ajout" on public.education for insert to authenticated with check (user_id = (select auth.uid()));
create policy "modification" on public.education for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "suppression" on public.education for delete to authenticated using (user_id = (select auth.uid()));

create policy "lecture" on public.profile_languages for select to authenticated using (private.can_view_profile(user_id));
create policy "ajout" on public.profile_languages for insert to authenticated with check (user_id = (select auth.uid()));
create policy "modification" on public.profile_languages for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "suppression" on public.profile_languages for delete to authenticated using (user_id = (select auth.uid()));

create policy "lecture" on public.portfolios for select to authenticated using (private.can_view_profile(user_id));
create policy "ajout" on public.portfolios for insert to authenticated with check (user_id = (select auth.uid()));
create policy "modification" on public.portfolios for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "suppression" on public.portfolios for delete to authenticated using (user_id = (select auth.uid()));

-- Entreprises : publiques sauf si suspendues ; gérées par owner/manager.
create policy "visiteur lit entreprise" on public.companies for select to anon using (not is_suspended);
create policy "membre lit entreprise" on public.companies for select to authenticated
  using (not is_suspended or private.is_company_member(id) or (select private.is_admin()));
create policy "creation entreprise" on public.companies for insert to authenticated
  with check ((created_by = (select auth.uid()) and (select private.my_role()) in ('recruiter', 'company'))
              or (select private.is_admin()));
create policy "modification entreprise" on public.companies for update to authenticated
  using (private.can_manage_company(id) or (select private.is_admin()))
  with check (private.can_manage_company(id) or (select private.is_admin()));
create policy "suppression entreprise" on public.companies for delete to authenticated
  using (private.is_company_owner(id) or (select private.is_admin()));

-- Membres : seul un propriétaire ajoute ou change un membre ; chacun peut partir.
create policy "lecture membres" on public.company_members for select to authenticated
  using (private.is_company_member(company_id) or (select private.is_admin()));
create policy "ajout membre" on public.company_members for insert to authenticated
  with check (private.is_company_owner(company_id) or (select private.is_admin()));
create policy "modification membre" on public.company_members for update to authenticated
  using (private.is_company_owner(company_id) or (select private.is_admin()))
  with check (private.is_company_owner(company_id) or (select private.is_admin()));
create policy "retrait membre" on public.company_members for delete to authenticated
  using (user_id = (select auth.uid()) or private.is_company_owner(company_id) or (select private.is_admin()));

-- Catégories : lecture libre, gestion admin.
create policy "lecture categories" on public.job_categories for select to anon, authenticated using (true);
create policy "admin ajoute categorie" on public.job_categories for insert to authenticated
  with check ((select private.is_admin()));
create policy "admin modifie categorie" on public.job_categories for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin supprime categorie" on public.job_categories for delete to authenticated
  using ((select private.is_admin()));

-- Offres : seules les offres publiées sont publiques.
-- Un candidat continue à voir une offre à laquelle il a postulé.
create policy "visiteur lit offres" on public.jobs for select to anon
  using (status = 'published' and private.is_company_active(company_id));
create policy "membre lit offres" on public.jobs for select to authenticated
  using ((status = 'published' and private.is_company_active(company_id))
         or private.is_company_member(company_id)
         or private.has_applied(id)
         or (select private.is_admin()));
create policy "creation offre" on public.jobs for insert to authenticated
  with check ((created_by = (select auth.uid()) and private.is_company_member(company_id))
              or (select private.is_admin()));
create policy "modification offre" on public.jobs for update to authenticated
  using (private.can_manage_company(company_id)
         or (created_by = (select auth.uid()) and private.is_company_member(company_id))
         or (select private.is_admin()))
  with check (private.can_manage_company(company_id)
         or (created_by = (select auth.uid()) and private.is_company_member(company_id))
         or (select private.is_admin()));
create policy "suppression offre" on public.jobs for delete to authenticated
  using ((status <> 'suspended'
          and (private.can_manage_company(company_id)
               or (created_by = (select auth.uid()) and private.is_company_member(company_id))))
         or (select private.is_admin()));

-- Candidatures : visibles par le candidat, le recruteur concerné et les admins.
create policy "lecture candidatures" on public.applications for select to authenticated
  using (candidate_id = (select auth.uid()) or private.can_manage_job(job_id) or (select private.is_admin()));
create policy "postuler" on public.applications for insert to authenticated
  with check (candidate_id = (select auth.uid())
              and status = 'pending'
              and (select private.my_role()) = 'candidate'
              and private.is_job_open(job_id));
create policy "suivi candidature" on public.applications for update to authenticated
  using (candidate_id = (select auth.uid()) or private.can_manage_job(job_id))
  with check (candidate_id = (select auth.uid()) or private.can_manage_job(job_id));

-- Notes internes : recruteurs concernés uniquement.
create policy "lecture notes" on public.application_notes for select to authenticated
  using (private.can_manage_application(application_id));
create policy "ajout note" on public.application_notes for insert to authenticated
  with check (author_id = (select auth.uid()) and private.can_manage_application(application_id));
create policy "suppression de sa note" on public.application_notes for delete to authenticated
  using (author_id = (select auth.uid()) and private.can_manage_application(application_id));

-- Favoris et notifications : strictement personnels.
create policy "lecture favoris" on public.saved_jobs for select to authenticated using (user_id = (select auth.uid()));
create policy "ajout favori" on public.saved_jobs for insert to authenticated with check (user_id = (select auth.uid()));
create policy "suppression favori" on public.saved_jobs for delete to authenticated using (user_id = (select auth.uid()));

create policy "lecture notifications" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "marquer comme lue" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "suppression notification" on public.notifications for delete to authenticated using (user_id = (select auth.uid()));

-- Signalements : un membre signale et suit les siens, les admins traitent.
create policy "lecture signalements" on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()) or (select private.is_admin()));
create policy "signaler" on public.reports for insert to authenticated
  with check (reporter_id = (select auth.uid()));
create policy "traiter signalement" on public.reports for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Newsletter et messages de contact : lisibles par les admins seulement.
create policy "admin lit abonnes" on public.newsletter_subscribers for select to authenticated using ((select private.is_admin()));
create policy "admin supprime abonne" on public.newsletter_subscribers for delete to authenticated using ((select private.is_admin()));

create policy "envoyer un message" on public.contact_messages for insert to anon, authenticated with check (not is_handled);
create policy "admin lit messages" on public.contact_messages for select to authenticated using ((select private.is_admin()));
create policy "admin traite message" on public.contact_messages for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin supprime message" on public.contact_messages for delete to authenticated using ((select private.is_admin()));

-- Paramètres du site : lecture libre, modification admin.
create policy "lecture parametres" on public.site_settings for select to anon, authenticated using (true);
create policy "admin modifie parametres" on public.site_settings for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));


-- ============================================================================
-- ÉTAPE 17 : STOCKAGE DES FICHIERS
-- Organisation obligatoire des dossiers :
--   avatars/<id utilisateur>/photo.jpg          public, 2 Mo
--   portfolio/<id utilisateur>/projet.jpg       public, 5 Mo
--   company-logos/<id entreprise>/logo.png      public, 2 Mo
--   cvs/<id utilisateur>/cv.pdf                 PRIVÉ,  5 Mo
-- Un CV s'ouvre avec un lien temporaire : createSignedUrl(chemin, 60)
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('avatars',       'avatars',       true,  2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('portfolio',     'portfolio',     true,  5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('company-logos', 'company-logos', true,  2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('cvs',           'cvs',           false, 5242880, array['application/pdf', 'application/msword',
     'application/vnd.openxmlformats-officedocument.wordprocessingml.document']);

-- Fichiers personnels : chacun gère uniquement son propre dossier.
create policy "ulb lit ses fichiers" on storage.objects for select to authenticated
  using (bucket_id in ('avatars', 'portfolio', 'cvs')
         and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "ulb ajoute ses fichiers" on storage.objects for insert to authenticated
  with check (bucket_id in ('avatars', 'portfolio', 'cvs')
              and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "ulb modifie ses fichiers" on storage.objects for update to authenticated
  using (bucket_id in ('avatars', 'portfolio', 'cvs')
         and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id in ('avatars', 'portfolio', 'cvs')
              and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "ulb supprime ses fichiers" on storage.objects for delete to authenticated
  using (bucket_id in ('avatars', 'portfolio', 'cvs')
         and (storage.foldername(name))[1] = (select auth.uid())::text);

-- CV : lecture supplémentaire pour le recruteur qui a reçu la candidature.
create policy "ulb recruteur lit cv recu" on storage.objects for select to authenticated
  using (bucket_id = 'cvs' and private.can_read_cv(name));

-- Logos : gérés par les owner/manager de l'entreprise.
create policy "ulb lit logo" on storage.objects for select to authenticated
  using (bucket_id = 'company-logos' and private.can_manage_company_folder((storage.foldername(name))[1]));
create policy "ulb ajoute logo" on storage.objects for insert to authenticated
  with check (bucket_id = 'company-logos' and private.can_manage_company_folder((storage.foldername(name))[1]));
create policy "ulb modifie logo" on storage.objects for update to authenticated
  using (bucket_id = 'company-logos' and private.can_manage_company_folder((storage.foldername(name))[1]))
  with check (bucket_id = 'company-logos' and private.can_manage_company_folder((storage.foldername(name))[1]));
create policy "ulb supprime logo" on storage.objects for delete to authenticated
  using (bucket_id = 'company-logos' and private.can_manage_company_folder((storage.foldername(name))[1]));


-- ============================================================================
-- ÉTAPE 18 : TEMPS RÉEL ET DONNÉES DE DÉPART
-- ============================================================================

-- Les notifications arrivent sans recharger la page (les règles RLS
-- s'appliquent aussi : chacun ne reçoit que les siennes).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;

-- Catégories déjà utilisées par le site.
insert into public.job_categories (name, position) values
  ('Emploi', 1), ('Stage', 2), ('Freelance', 3),
  ('Télétravail', 4), ('Bourses', 5), ('Formations', 6);

-- Ligne unique des paramètres (modifiable ensuite depuis l'administration).
insert into public.site_settings (cv_builder_url) values ('https://cv.soft-altsoft.com/');

commit;

-- Demande à l'API de prendre en compte les nouvelles tables immédiatement.
notify pgrst, 'reload schema';


-- ============================================================================
-- ÉTAPE 19 : À FAIRE À LA MAIN
-- ============================================================================
--
-- A. CRÉER LE PREMIER SUPER-ADMINISTRATEUR
--    1. Créer d'abord ton compte : Authentication > Users > Add user
--       (ou « Continuer avec Google » sur le site).
--    2. Dans une NOUVELLE requête du SQL Editor, coller les lignes ci-dessous
--       sans les « -- », remplacer l'email par le tien, puis exécuter :
--
--    update public.user_roles set role = 'super_admin'
--    where user_id = (select id from auth.users where email = 'TON_EMAIL_ICI')
--    returning user_id, role;
--
--    Une ligne doit s'afficher. Si rien ne s'affiche, l'email est incorrect.
--
-- B. RÉGLAGES QUI NE PEUVENT PAS SE FAIRE EN SQL
--    Authentication > URL Configuration
--      - Site URL      : http://localhost:5173 (le vrai domaine en production)
--      - Redirect URLs : http://localhost:5173/**
--                        puis https://TON-DOMAINE/** au moment du déploiement
-- ============================================================================
