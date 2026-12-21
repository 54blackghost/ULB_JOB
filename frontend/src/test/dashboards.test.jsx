import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, test, vi } from "vitest";
import { calls, errors, reads, results, session, tables, uid } from "./fake-supabase";

vi.mock("../lib/supabase-client", () => import("./fake-supabase"));

import App from "../App";
import { Toaster } from "../components/ui/sonner";
import { AuthProvider } from "../context/AuthContext";
import { rankCandidates } from "../features/recruiter/recruiting";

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
const click = (name) => fireEvent.click(screen.getByRole("button", { name }));
const writes = (table) => calls.filter((c) => c.table === table);
const login = (role) => {
  session.user = { id: uid, email: "a@x.co" };
  tables.user_roles = [{ role, is_suspended: false }];
};

const company = { id: "c1", slug: "kola-c1", name: "Kola Technologies", is_suspended: false };
const job = {
  id: "j1", slug: "designer-j1", company_id: "c1", title: "UI/UX Designer", status: "published",
  description: "Une description", responsibilities: [], requirements: [], required_skills: ["Figma"],
  country: "Cameroun", city: "Douala", contract_type: "CDI", company, category: { name: "Design" },
};
const application = (id, status, skills, wanted = ["Figma", "React"]) => ({
  id,
  status,
  job_id: "j1",
  job: { title: "UI/UX Designer", required_skills: wanted },
  candidate: { id, first_name: id, profile_skills: skills.map((name) => ({ skills: { name } })) },
});

beforeEach(() => {
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  for (const store of [tables, errors, results])
    for (const key of Object.keys(store)) delete store[key];
  calls.length = reads.length = 0;
  session.user = null;
  Object.assign(tables, {
    jobs: [job],
    companies: [company],
    company_members: [{ role: "owner", company }],
    profiles: [{ id: uid, first_name: "Awa" }],
  });
});

// ---------------------------------------------------------------- recruteur

test("les candidats sont classés par avancement puis par compétences communes", () => {
  const ranked = rankCandidates([
    application("moitie", "pending", ["react"]),
    application("aucune", "pending", ["Excel"]),
    application("complet", "pending", [" FIGMA ", "React"]),
    application("presel", "shortlisted", []),
    { ...application("masque", "pending", []), candidate: null },
  ]);
  expect(ranked.map((a) => [a.id, a.matches, a.wanted])).toEqual([
    ["presel", 0, 2],
    ["complet", 2, 2],
    ["moitie", 1, 2],
  ]);
});

test("le recruteur voit ses chiffres, limités à ses entreprises", async () => {
  login("recruiter");
  tables.applications = [application("Moussa", "pending", ["Figma"])];
  open("/recruiter");
  expect(await screen.findByText("Moussa", {}, wait)).toBeInTheDocument();
  expect(screen.getByText("1/2 compétences")).toBeInTheDocument();
  expect(screen.getByText("Candidatures reçues")).toBeInTheDocument();
  const applied = reads.filter((r) => r.table === "applications");
  expect(applied.length).toBeGreaterThan(0);
  for (const read of applied) expect(read.filters["job.company_id"]).toEqual(["c1"]);
});

const team = [
  { user_id: uid, email: "a@x.co", full_name: "Awa Diop", role: "owner" },
  { user_id: "u2", email: "b@x.co", full_name: null, role: "recruiter" },
];

test("un propriétaire ajoute, change et retire un membre", async () => {
  login("recruiter");
  results.get_company_team = { data: team };
  open("/recruiter/companies/c1/team");
  fireEvent.change(await screen.findByLabelText("Rôle de b@x.co", {}, wait), {
    target: { value: "manager" },
  });
  await waitFor(() =>
    expect(writes("company_members")[0]).toMatchObject({
      values: { role: "manager" },
      filters: { company_id: "c1", user_id: "u2" },
    }),
  );
  fireEvent.change(screen.getByLabelText("Email du compte *"), { target: { value: "c@x.co" } });
  click("Ajouter");
  await waitFor(() =>
    expect(calls).toContainEqual({
      kind: "rpc",
      name: "add_company_member",
      args: { target_company: "c1", member_email: "c@x.co", member_role: "recruiter" },
    }),
  );
  click("Retirer b@x.co");
  click("Confirmer");
  await waitFor(() =>
    expect(writes("company_members")[1]).toMatchObject({ kind: "delete", filters: { user_id: "u2" } }),
  );
});

test("le refus de la base est affiché lors d'un ajout", async () => {
  login("recruiter");
  results.get_company_team = { data: team };
  results.add_company_member = {
    error: { code: "P0001", message: "Aucun compte recruteur actif ne correspond à cet email." },
  };
  open("/recruiter/companies/c1/team");
  fireEvent.change(await screen.findByLabelText("Email du compte *", {}, wait), {
    target: { value: "z@x.co" },
  });
  click("Ajouter");
  expect(await screen.findByRole("alert")).toHaveTextContent("Aucun compte recruteur actif");
});

test("un simple recruteur peut seulement quitter l'équipe", async () => {
  login("recruiter");
  tables.company_members = [{ role: "recruiter", company }];
  results.get_company_team = { data: [{ ...team[0], role: "recruiter" }, { ...team[1], role: "owner" }] };
  open("/recruiter/companies/c1/team");
  expect(await screen.findByRole("button", { name: "Quitter l’entreprise" }, wait)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /^Retirer/ })).toBeNull();
  expect(screen.queryByLabelText("Email du compte *")).toBeNull();
});

test("sans le script SQL, la page équipe l'explique", async () => {
  login("recruiter");
  results.get_company_team = { error: { code: "PGRST202" } };
  open("/recruiter/companies/c1/team");
  expect(await screen.findByText(/pas encore activée/, {}, wait)).toBeInTheDocument();
});

// ---------------------------------------------------------------- candidat

test("le candidat voit des offres liées à ses compétences, sans celles déjà demandées", async () => {
  login("candidate");
  results.get_my_dashboard = { data: { completion: 45, completion_details: {}, skills_count: 1 } };
  tables.profile_skills = [{ skills: { name: 'fig"ma' } }];
  tables.applications = [{ id: "a1", job_id: "j7", status: "pending", job: { title: "Comptable", slug: "c" } }];
  tables.notifications = [{ id: "n1", title: "Bienvenue", created_at: "2026-12-18T10:00:00Z" }];
  open("/account");
  expect(await screen.findByRole("link", { name: "UI/UX Designer" }, wait)).toBeInTheDocument();
  expect(await screen.findByText("Comptable")).toBeInTheDocument();
  expect(await screen.findByText("Bienvenue")).toBeInTheDocument();
  expect(reads.find((r) => r.filters.required_skills).filters).toMatchObject({
    status: "published",
    required_skills: 'ov.{"fig ma","Fig ma","FIG MA"}',
    id: "not.in.(j7)",
  });
});

// ---------------------------------------------------------------- signalements

test("un membre signale une offre", async () => {
  login("candidate");
  open("/jobs/designer-j1");
  fireEvent.click(await screen.findByRole("button", { name: "Signaler" }, wait));
  const form = within(screen.getByLabelText("Motif *").closest("form"));
  fireEvent.click(form.getByRole("button", { name: "Envoyer" }));
  // Sans motif, le navigateur bloque l'envoi.
  expect(writes("reports")).toHaveLength(0);
  fireEvent.change(form.getByLabelText("Motif *"), { target: { value: "Autre" } });
  fireEvent.click(form.getByRole("button", { name: "Envoyer" }));
  await waitFor(() =>
    expect(writes("reports")[0].values).toEqual({
      target_type: "job",
      target_id: "j1",
      reason: "Autre",
      details: null,
    }),
  );
});

test("un admin suspend l'offre signalée et clôt le signalement", async () => {
  login("admin");
  tables.reports = [
    { id: "r1", target_type: "job", target_id: "j1", reason: "Arnaque", status: "open", created_at: "2026-12-18T10:00:00Z" },
    { id: "r2", target_type: "company", target_id: "supprimee", reason: "Autre", status: "open", created_at: "2026-12-18T10:00:00Z" },
  ];
  open("/admin/reports");
  expect(await screen.findByText("Élément supprimé", {}, wait)).toBeInTheDocument();
  // Un élément supprimé ne peut plus être suspendu : un seul bouton.
  click("Suspendre");
  expect(writes("jobs")).toHaveLength(0);
  click("Confirmer");
  await waitFor(() => expect(writes("reports")).toHaveLength(1));
  expect(writes("jobs")[0]).toMatchObject({ values: { status: "suspended" }, filters: { id: "j1" } });
  expect(writes("reports")[0]).toMatchObject({ values: { status: "resolved" }, filters: { id: "r1" } });
});

test("un candidat n'accède pas aux signalements", async () => {
  login("candidate");
  open("/admin/reports");
  expect(await screen.findByText("Accès refusé", {}, wait)).toBeInTheDocument();
});
