import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, test, vi } from "vitest";
import { calls, errors, reads, session, tables, uid } from "./fake-supabase";

vi.mock("../lib/supabase-client", () => import("./fake-supabase"));

import App from "../App";
import { Toaster } from "../components/ui/sonner";
import { AuthProvider } from "../context/AuthContext";
import { listPublicJobs } from "../services/jobs";

const open = (path) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter initialEntries={[path]}>
        <AuthProvider>
          <App />
          <Toaster />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
const wait = { timeout: 10000 };
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name) => fireEvent.click(screen.getByRole("button", { name }));
const writes = (table) => calls.filter((c) => c.table === table);
const lastRead = (table) => reads.findLast((r) => r.table === table);

const company = { id: "c1", slug: "kola-c1", name: "Kola Technologies", is_suspended: false };
const job = {
  id: "j1",
  slug: "designer-j1",
  company_id: "c1",
  category_id: "k1",
  created_by: uid,
  title: "UI/UX Designer",
  short_description: "Conçois nos interfaces.",
  description: "Tu conçois les interfaces de nos produits.",
  responsibilities: ["Dessiner des maquettes"],
  requirements: ["Deux ans d’expérience"],
  required_skills: ["Figma"],
  country: "Cameroun",
  city: "Douala",
  location_type: "Hybride",
  contract_type: "CDI",
  sector: "Informatique et numérique",
  salary_min: 300000,
  salary_max: null,
  currency: "XAF",
  deadline: null,
  status: "published",
  application_url: null,
  published_at: "2026-12-01T10:00:00Z",
  company,
  category: { name: "Design" },
  applications: [{ count: 2 }],
};

const login = (role) => {
  session.user = { id: uid, email: "a@x.co" };
  tables.user_roles = [{ role, is_suspended: false }];
};

beforeEach(() => {
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  for (const store of [tables, errors]) for (const key of Object.keys(store)) delete store[key];
  calls.length = reads.length = 0;
  session.user = null;
  Object.assign(tables, {
    jobs: [job],
    companies: [company],
    company_members: [{ role: "owner", company }],
    job_categories: [{ id: "k1", name: "Design", position: 0, jobs: [{ count: 1 }] }],
    profile_private: [{ user_id: uid, cv_path: `${uid}/cv.pdf` }],
    profiles: [{ id: uid, first_name: "Awa" }],
  });
});

// ---------------------------------------------------------------- recherche

test("un clic sur une offre ouvre son détail", async () => {
  open("/jobs");
  fireEvent.click(await screen.findByRole("link", { name: "UI/UX Designer" }, wait));
  expect(await screen.findByText("Dessiner des maquettes", {}, wait)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Kola Technologies" })).toHaveAttribute(
    "href",
    "/companies/kola-c1",
  );
  expect(screen.getByRole("link", { name: "SE CONNECTER POUR POSTULER" })).toBeInTheDocument();
});

test.each([
  ["/stages", { "category.name": "Stage" }],
  ["/freelance", { "category.name": "Freelance" }],
  ["/remote", { location_type: "À distance" }],
  ["/jobs?category=Bourses", { "category.name": "Bourses" }],
])("%s applique son filtre dans la base", async (path, filter) => {
  open(path);
  expect(await screen.findByText("1 opportunité", {}, wait)).toBeInTheDocument();
  expect(lastRead("jobs").filters).toMatchObject({ status: "published", ...filter });
});

test("la recherche exclut les offres expirées et neutralise les caractères de filtre", async () => {
  tables.companies = [];
  await listPublicJobs({ query: 'react"),status.eq.(draft', sort: "relevance" }, 2, 6);
  const { or, range } = lastRead("jobs");
  expect(or[0]).toMatch(/^deadline\.is\.null,deadline\.gte\.\d{4}-\d\d-\d\d$/);
  expect(or[1]).toContain('title.ilike."*react status.eq. draft*"');
  expect(range).toEqual([6, 11]);
});

test("une recherche sans résultat propose d'effacer les filtres", async () => {
  tables.jobs = [];
  open("/jobs");
  expect(await screen.findByText("Aucune opportunité pour le moment", {}, wait)).toBeInTheDocument();
});

test("une offre absente affiche un message", async () => {
  tables.jobs = [];
  open("/jobs/inconnue");
  expect(await screen.findByText("Cette offre n’est pas disponible.", {}, wait)).toBeInTheDocument();
});

// ---------------------------------------------------------------- candidat

const startApplying = async () => {
  const button = await screen.findByRole("button", { name: "POSTULER MAINTENANT" }, wait);
  await waitFor(() => expect(button).toBeEnabled());
  fireEvent.click(button);
};

test("un candidat postule avec son CV", async () => {
  login("candidate");
  open("/jobs/designer-j1");
  await startApplying();
  fireEvent.change(await screen.findByLabelText("Message au recruteur (facultatif)", {}, wait), {
    target: { value: "Bonjour" },
  });
  click("Envoyer ma candidature");
  await waitFor(() => expect(writes("applications")).toHaveLength(1));
  expect(writes("applications")[0]).toMatchObject({
    kind: "insert",
    values: { candidate_id: uid, job_id: "j1", cover_letter: "Bonjour", cv_path: `${uid}/cv.pdf` },
  });
});

test("une candidature sans CV n'est pas envoyée", async () => {
  login("candidate");
  tables.profile_private = [{ user_id: uid, cv_path: null }];
  open("/jobs/designer-j1");
  await startApplying();
  fireEvent.click(await screen.findByRole("button", { name: "Envoyer ma candidature" }, wait));
  expect(await screen.findByRole("alert")).toHaveTextContent("Ajoute ton CV");
  expect(writes("applications")).toHaveLength(0);
});

test("une offre déjà demandée affiche le statut au lieu du formulaire", async () => {
  login("candidate");
  tables.applications = [{ id: "a1", status: "reviewing" }];
  open("/jobs/designer-j1");
  expect(await screen.findByText("Statut : En cours d’examen", {}, wait)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "POSTULER MAINTENANT" })).toBeNull();
});

test("un recruteur ne peut pas postuler", async () => {
  login("recruiter");
  open("/jobs/designer-j1");
  expect(await screen.findByText(/Seuls les comptes candidats/, {}, wait)).toBeInTheDocument();
});

test.each([
  [{ deadline: "2020-01-01" }, "OFFRE EXPIRÉE"],
  [{ status: "archived" }, "CANDIDATURES FERMÉES"],
])("une offre fermée %o refuse les candidatures", async (change, label) => {
  login("candidate");
  tables.jobs = [{ ...job, ...change }];
  open("/jobs/designer-j1");
  expect(await screen.findByRole("button", { name: label }, wait)).toBeDisabled();
});

test("un candidat enregistre une offre", async () => {
  login("candidate");
  open("/jobs/designer-j1");
  const button = await screen.findByRole("button", { name: "Enregistrer l’offre" }, wait);
  await waitFor(() => expect(button).toBeEnabled());
  fireEvent.click(button);
  await waitFor(() =>
    expect(writes("saved_jobs")[0]).toMatchObject({
      kind: "insert",
      values: { user_id: uid, job_id: "j1" },
    }),
  );
});

test("un candidat retire sa candidature après confirmation", async () => {
  login("candidate");
  tables.applications = [
    { id: "a1", status: "pending", created_at: "2026-12-02T10:00:00Z", job },
    { id: "a2", status: "accepted", created_at: "2026-12-01T10:00:00Z", job },
  ];
  open("/account/applications");
  // Une candidature acceptée ne peut plus être retirée : un seul bouton.
  fireEvent.click(await screen.findByRole("button", { name: "Retirer" }, wait));
  expect(writes("applications")).toHaveLength(0);
  click("Confirmer");
  await waitFor(() =>
    expect(writes("applications")[0]).toMatchObject({
      filters: { id: "a1" },
      values: { status: "withdrawn" },
    }),
  );
});

test("une offre favorite devenue indisponible reste retirable", async () => {
  login("candidate");
  tables.saved_jobs = [{ job_id: "j9", job: null }];
  open("/account/saved");
  expect(await screen.findByText("Cette offre n’est plus visible : elle est fermée ou réservée aux abonnés.", {}, wait)).toBeInTheDocument();
  click("Retirer des favoris");
  await waitFor(() =>
    expect(writes("saved_jobs")[0]).toMatchObject({ kind: "delete", filters: { job_id: "j9" } }),
  );
});

// ---------------------------------------------------------------- recruteur

test("un candidat n'accède pas à l'espace recruteur", async () => {
  login("candidate");
  open("/recruiter");
  expect(await screen.findByText("Accès refusé", {}, wait)).toBeInTheDocument();
});

test("un recruteur sans entreprise est invité à en créer une", async () => {
  login("recruiter");
  tables.company_members = [];
  open("/recruiter/jobs/new");
  fireEvent.click(await screen.findByRole("link", { name: "Créer mon entreprise" }, wait));
  fireEvent.change(await screen.findByLabelText("Nom de l’entreprise *", {}, wait), {
    target: { value: "Kola" },
  });
  click("Enregistrer");
  await waitFor(() =>
    expect(writes("companies")[0]).toMatchObject({
      kind: "insert",
      values: { name: "Kola", country: "Cameroun", size: null },
    }),
  );
});

const fillJob = () => {
  type("Intitulé du poste *", "Développeur React");
  type("Catégorie *", "k1");
  type("Domaine d’activité *", "Informatique et numérique");
  type("Ville *", "Douala");
  type("Description courte *", "Rejoins notre équipe web.");
  type("Description complète *", "Tu développes nos applications web.");
  type("Compétences recherchées", "React\n\n TypeScript ");
};

test.each([
  ["Publier l’offre", "published"],
  ["Enregistrer comme brouillon", "draft"],
])("« %s » crée l'offre avec le statut %s", async (button, status) => {
  login("recruiter");
  open("/recruiter/jobs/new");
  await screen.findByLabelText("Intitulé du poste *", {}, wait);
  fillJob();
  click(button);
  await waitFor(() => expect(writes("jobs")).toHaveLength(1));
  expect(writes("jobs")[0].values).toMatchObject({
    status,
    company_id: "c1",
    category_id: "k1",
    required_skills: ["React", "TypeScript"],
    application_url: null,
  });
  // Réservé à l'administration : un recruteur ne doit même pas l'envoyer.
  expect(writes("jobs")[0].values).not.toHaveProperty("is_featured");
});

test("le formulaire refuse un salaire incohérent et une date passée", async () => {
  login("recruiter");
  open("/recruiter/jobs/new");
  await screen.findByLabelText("Intitulé du poste *", {}, wait);
  fillJob();
  type("Salaire mensuel minimum (facultatif)", "500");
  type("Salaire mensuel maximum (facultatif)", "100");
  click("Publier l’offre");
  expect(await screen.findByRole("alert")).toHaveTextContent("salaire maximum");
  type("Salaire mensuel maximum (facultatif)", "900");
  type("Date limite de candidature (facultatif)", "2020-01-01");
  click("Publier l’offre");
  await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("date limite"));
  expect(writes("jobs")).toHaveLength(0);
});

test("modifier une offre garde ses valeurs et son entreprise", async () => {
  login("recruiter");
  open("/recruiter/jobs/j1/edit");
  expect(await screen.findByLabelText("Compétences recherchées", {}, wait)).toHaveValue("Figma");
  expect(screen.queryByLabelText("Entreprise *")).toBeNull();
  click("Enregistrer");
  await waitFor(() => expect(writes("jobs")).toHaveLength(1));
  expect(writes("jobs")[0]).toMatchObject({
    kind: "update",
    filters: { id: "j1" },
    values: { title: job.title, salary_min: 300000, status: "published" },
  });
});

test("supprimer une offre avec candidatures conseille l'archivage", async () => {
  login("recruiter");
  errors.jobs = { code: "23503", message: "fk" };
  open("/recruiter");
  fireEvent.click(await screen.findByRole("button", { name: `Supprimer ${job.title}` }, wait));
  click("Confirmer");
  expect(await screen.findByText(/Archive-la pour conserver/, {}, wait)).toBeInTheDocument();
});

test("un simple membre ne voit pas les actions sur l'offre d'un collègue", async () => {
  login("recruiter");
  tables.company_members = [{ role: "recruiter", company }];
  tables.jobs = [{ ...job, created_by: "autre" }];
  open("/recruiter");
  expect(await screen.findByRole("link", { name: `Voir ${job.title}` }, wait)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: `Supprimer ${job.title}` })).toBeNull();
  expect(screen.queryByRole("link", { name: "Modifier Kola Technologies" })).toBeNull();
});

test("un recruteur change le statut et ajoute une note", async () => {
  login("recruiter");
  tables.applications = [
    {
      id: "a1",
      status: "pending",
      cover_letter: "Bonjour",
      cv_path: "x/cv.pdf",
      created_at: "2026-12-02T10:00:00Z",
      candidate: { id: "p1", first_name: "Moussa", last_name: "Ba" },
      notes: [],
    },
    {
      id: "a2",
      status: "withdrawn",
      cv_path: "y/cv.pdf",
      created_at: "2026-12-01T10:00:00Z",
      candidate: null,
      notes: [],
    },
  ];
  open("/recruiter/jobs/j1/applications");
  const card = within((await screen.findByText("Moussa Ba", {}, wait)).closest("li"));
  fireEvent.change(card.getByLabelText("Statut de Moussa Ba"), { target: { value: "accepted" } });
  await waitFor(() =>
    expect(writes("applications")[0]).toMatchObject({
      filters: { id: "a1" },
      values: { status: "accepted" },
    }),
  );
  fireEvent.change(card.getByLabelText("Nouvelle note"), { target: { value: "À rappeler" } });
  fireEvent.click(card.getByRole("button", { name: "Ajouter" }));
  await waitFor(() =>
    expect(writes("application_notes")[0].values).toEqual({
      application_id: "a1",
      author_id: uid,
      body: "À rappeler",
    }),
  );
  // Le CV d'une candidature retirée n'est plus proposé.
  expect(screen.getAllByRole("button", { name: /Consulter le CV/ })).toHaveLength(1);
});

test("la page entreprise affiche ses offres", async () => {
  open("/companies/kola-c1");
  expect(
    await screen.findByRole("heading", { level: 1, name: "Kola Technologies" }, wait),
  ).toBeInTheDocument();
  expect(await screen.findByRole("link", { name: job.title }, wait)).toBeInTheDocument();
  expect(lastRead("jobs").filters).toMatchObject({ company_id: "c1", status: "published" });
});

// ---------------------------------------------------------------- administration

test("un admin met une offre à la une, la suspend et vérifie une entreprise", async () => {
  login("admin");
  const { unmount } = open("/admin/jobs");
  fireEvent.click(await screen.findByRole("button", { name: `Mettre à la une ${job.title}` }, wait));
  await waitFor(() => expect(writes("jobs")[0].values).toEqual({ is_featured: true }));
  const suspend = screen.getByRole("button", { name: `Suspendre ${job.title}` });
  await waitFor(() => expect(suspend).toBeEnabled());
  fireEvent.click(suspend);
  await waitFor(() => expect(writes("jobs")[1].values).toEqual({ status: "suspended" }));
  unmount();
  open("/admin/companies");
  fireEvent.click(await screen.findByRole("button", { name: "Vérifier" }, wait));
  await waitFor(() => expect(writes("companies")[0].values).toEqual({ is_verified: true }));
});

test("un admin colle une annonce, vérifie chaque poste et le publie", async () => {
  login("admin");
  open("/admin/jobs/import");
  fireEvent.change(await screen.findByLabelText("Annonce à importer", {}, wait), {
    target: {
      value: `🌟 OFFRE D'EMPLOI 🌟
📍 Yaoundé, Centre Ville
Secteur d'activité : Hôtellerie
👤 01 ASSISTANT RH
💼 Expérience : 03-05 ans
💰 Salaire : 250.000f
👤 01 RÉCEPTIONNISTE
➕ S'exprimer en plusieurs langues
📩 Candidature :
Déposer le CV au Palais des Congrès avant le 15 mars 2030.`,
    },
  });
  click("Analyser l’annonce");
  const first = await screen.findByRole("region", { name: "Offre 1 : Assistant RH" }, wait);
  const second = screen.getByRole("region", { name: "Offre 2 : Réceptionniste" });
  expect(within(first).getByText(/CDI par défaut/)).toBeInTheDocument();
  expect(writes("jobs")).toHaveLength(0);

  // L'admin corrige le contrat avant de publier.
  fireEvent.change(within(first).getByLabelText("Type de contrat"), { target: { value: "CDD" } });
  fireEvent.click(within(first).getByRole("button", { name: "Publier l’offre" }));
  await waitFor(() => expect(writes("jobs")).toHaveLength(1));
  expect(writes("jobs")[0]).toMatchObject({
    kind: "insert",
    values: {
      status: "published",
      title: "Assistant RH",
      company_id: null,
      company_name: null,
      category_id: "k1",
      sector: "Hôtellerie et restauration",
      contract_type: "CDD",
      city: "Yaoundé",
      salary_min: 250000,
      deadline: "2030-03-15",
      requirements: ["Expérience : 03-05 ans"],
      apply_instructions: "Candidature :\nDéposer le CV au Palais des Congrès avant le 15 mars 2030.",
    },
  });
  expect(await screen.findByText(/publiée\./, {}, wait)).toBeInTheDocument();

  fireEvent.click(within(second).getByRole("button", { name: "Ignorer cette offre" }));
  expect(screen.queryByRole("region", { name: /Réceptionniste/ })).toBeNull();
  expect(writes("jobs")).toHaveLength(1);
});

test("une offre externe affiche ses instructions à la place de la candidature", async () => {
  login("candidate");
  tables.jobs = [{ ...job, apply_instructions: "Déposer le CV au Palais des Congrès." }];
  open(`/jobs/${job.slug}`);
  expect(await screen.findByText("Déposer le CV au Palais des Congrès.", {}, wait)).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Comment postuler" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /POSTULER/ })).toBeNull();
});

test("sans entreprise, l'admin doit indiquer comment postuler ; l'entreprise citée est reprise", async () => {
  login("admin");
  open("/admin/jobs/import");
  fireEvent.change(await screen.findByLabelText("Annonce à importer", {}, wait), {
    target: { value: "EY is Hiring | Cybersecurity Professionals\nWe are looking for experts with 5+ years of experience.\n📍 Douala" },
  });
  click("Analyser l’annonce");
  const offer = await screen.findByRole("region", { name: "Offre 1 : Cybersecurity Professionals" }, wait);
  expect(within(offer).getByLabelText("Nom de l’entreprise affiché (facultatif)")).toHaveValue("EY");
  expect(within(offer).getByLabelText("Entreprise")).toHaveValue("");
  fireEvent.click(within(offer).getByRole("button", { name: "Publier l’offre" }));
  expect(await within(offer).findByText(/Sans entreprise, indique comment postuler/)).toBeInTheDocument();
  expect(writes("jobs")).toHaveLength(0);
  fireEvent.change(within(offer).getByLabelText("Comment postuler (offre externe, facultatif)"), {
    target: { value: "Écrire à rh@example.com" },
  });
  fireEvent.click(within(offer).getByRole("button", { name: "Publier l’offre" }));
  await waitFor(() => expect(writes("jobs")).toHaveLength(1));
  expect(writes("jobs")[0].values).toMatchObject({ company_id: null, company_name: "EY", city: "Douala" });
});

test("un lien seul explique qu'il faut coller le texte de la publication", async () => {
  login("admin");
  open("/admin/jobs/import");
  fireEvent.change(await screen.findByLabelText("Annonce à importer", {}, wait), {
    target: { value: "https://www.linkedin.com/posts/offre-123" },
  });
  click("Analyser l’annonce");
  expect(await screen.findByText(/Un lien seul ne peut pas être lu/, {}, wait)).toBeInTheDocument();
});

test("une offre sans fiche entreprise affiche son nom et son image", async () => {
  tables.jobs = [
    {
      ...job,
      company_id: null,
      company: null,
      company_name: "EY",
      application_url: "https://example.com/postuler",
      image_url: "https://p.supabase.co/storage/v1/object/public/job-images/u1/a.png",
    },
  ];
  open(`/jobs/${job.slug}`);
  expect(await screen.findByRole("img", { name: "Visuel de l’annonce : UI/UX Designer" }, wait)).toHaveAttribute(
    "src",
    "https://p.supabase.co/storage/v1/object/public/job-images/u1/a.png",
  );
  expect(screen.getByText(/^EY · Douala/)).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "EY" })).toBeNull();
});
