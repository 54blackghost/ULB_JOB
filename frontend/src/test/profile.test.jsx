import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, test, vi } from "vitest";

// Faux Supabase : renvoie les lignes de « tables » et enregistre chaque écriture.
const { tables, calls, uid } = vi.hoisted(() => ({
  tables: {},
  calls: [],
  uid: "00000000-0000-4000-8000-000000000001",
}));

vi.mock("../lib/supabase-client", () => {
  const from = (table) => {
    let single = false;
    const op = { table, filters: {} };
    const run = () => {
      if (op.kind) calls.push(op);
      const rows = op.kind ? [op.values ?? {}] : (tables[table] ?? []);
      return Promise.resolve({ data: single ? (rows[0] ?? null) : rows, error: null, count: 0 });
    };
    const query = {
      select: () => query,
      order: () => query,
      ilike: () => query,
      eq: (column, value) => ((op.filters[column] = value), query),
      insert: (values) => (Object.assign(op, { kind: "insert", values }), query),
      update: (values) => (Object.assign(op, { kind: "update", values }), query),
      delete: () => ((op.kind = "delete"), query),
      single: () => ((single = true), query),
      maybeSingle: () => ((single = true), query),
      then: (ok, ko) => run().then(ok, ko),
    };
    return query;
  };
  const storage = {
    from: (bucket) => ({
      upload: async (path, file) => {
        calls.push({ kind: "upload", bucket, path, type: file.type });
        return { data: { path }, error: null };
      },
      remove: async (paths) => {
        calls.push({ kind: "remove", bucket, paths });
        return { data: [], error: null };
      },
      getPublicUrl: (path) => ({
        data: { publicUrl: `https://x.co/storage/v1/object/public/${bucket}/${path}` },
      }),
    }),
  };
  const rpc = async (name, args) => {
    calls.push({ kind: "rpc", name, args });
    return { data: null, error: null };
  };
  const auth = {
    onAuthStateChange: (callback) => {
      queueMicrotask(() => callback("INITIAL_SESSION", { user: { id: uid, email: "a@x.co" } }));
      return { data: { subscription: { unsubscribe: () => {} } } };
    },
  };
  return { openedFromInvalidLink: false, supabase: { auth, from, rpc, storage } };
});

import App from "../App";
import { Toaster } from "../components/ui/sonner";
import { AuthProvider } from "../context/AuthContext";
import { progressLabel, suggestions } from "../features/profile/progress";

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
const section = async (name) =>
  within((await screen.findByRole("heading", { name }, wait)).closest("section"));
const type = (scope, label, value) =>
  fireEvent.change(scope.getByLabelText(label), { target: { value } });
const writes = (table) => calls.filter((c) => c.table === table);

beforeEach(() => {
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  Element.prototype.scrollIntoView = () => {};
  calls.length = 0;
  for (const key of Object.keys(tables)) delete tables[key];
  Object.assign(tables, {
    user_roles: [{ role: "candidate", is_suspended: false }],
    profiles: [{ id: uid, first_name: "Awa", availability: "open", is_public: false }],
    profile_private: [{ user_id: uid, contact_email: "a@x.co", job_alerts: true, cv_path: null }],
    skills: [{ id: "s1", name: "React" }],
  });
});

test("les suggestions commencent par les étapes qui rapportent le plus", () => {
  expect(suggestions({ skills: 20, photo: 10 })[0]).toMatchObject({ key: "experience", points: 15 });
  const all = suggestions({});
  expect(all.reduce((sum, s) => sum + s.points, 0)).toBe(100);
  expect(progressLabel(100)).toBe("Profil complet");
});

test("modifie les informations, avec null pour les champs vides", async () => {
  open("/account/profile");
  const s = await section("Informations professionnelles");
  type(s, "Titre professionnel", "  Développeuse  ");
  fireEvent.click(s.getByRole("button", { name: "Enregistrer" }));
  await waitFor(() => expect(writes("profiles")).toHaveLength(1));
  expect(writes("profiles")[0]).toMatchObject({
    kind: "update",
    filters: { id: uid },
    values: { first_name: "Awa", headline: "Développeuse", bio: null, availability: "open" },
  });
});

test("refuse un lien dangereux", async () => {
  open("/account/profile");
  const s = await section("Informations professionnelles");
  type(s, "Site web", "javascript:alert(1)");
  fireEvent.click(s.getByRole("button", { name: "Enregistrer" }));
  expect(await s.findByRole("alert")).toHaveTextContent("http://");
  expect(writes("profiles")).toHaveLength(0);
});

test("ajoute une compétence en réutilisant le catalogue", async () => {
  open("/account/profile");
  const s = await section("Compétences");
  fireEvent.click(s.getByRole("button", { name: "Ajouter" }));
  type(s, /^Compétence/, "react");
  type(s, "Années d’expérience", "2.5");
  fireEvent.click(s.getByRole("button", { name: "Enregistrer" }));
  await waitFor(() => expect(writes("profile_skills")).toHaveLength(1));
  expect(writes("profile_skills")[0].values).toEqual({
    user_id: uid,
    skill_id: "s1",
    level: "intermediate",
    years_experience: 2.5,
    achievements: null,
  });
  expect(writes("skills")).toHaveLength(0);
});

test("supprime une compétence après confirmation", async () => {
  tables.profile_skills = [
    { skill_id: "s1", level: "expert", years_experience: 1, skills: { name: "React" } },
  ];
  open("/account/profile");
  const s = await section("Compétences");
  fireEvent.click(s.getByRole("button", { name: "Supprimer React" }));
  expect(writes("profile_skills")).toHaveLength(0);
  fireEvent.click(screen.getByRole("button", { name: "Confirmer" }));
  await waitFor(() =>
    expect(writes("profile_skills")[0]).toMatchObject({
      kind: "delete",
      filters: { user_id: uid, skill_id: "s1" },
    }),
  );
});

test("refuse une expérience qui finit avant de commencer", async () => {
  open("/account/profile");
  const s = await section("Expériences professionnelles");
  fireEvent.click(s.getByRole("button", { name: "Ajouter" }));
  type(s, /^Poste/, "Stagiaire");
  type(s, /^Entreprise/, "Kola");
  type(s, /^Début/, "2025-06-01");
  type(s, /^Fin/, "2025-01-01");
  fireEvent.click(s.getByRole("button", { name: "Enregistrer" }));
  expect(await s.findByRole("alert")).toHaveTextContent("après la date de début");
  expect(writes("experiences")).toHaveLength(0);
});

const sendCv = async (file) =>
  fireEvent.change((await section("CV")).getByLabelText("CV"), { target: { files: [file] } });

test("dépose un CV dans le dossier du membre", async () => {
  open("/account/profile");
  await sendCv(new File(["x"], "cv.pdf", { type: "application/pdf" }));
  await waitFor(() => expect(writes("profile_private")).toHaveLength(1));
  const sent = calls.find((c) => c.kind === "upload");
  expect(sent).toMatchObject({ bucket: "cvs", type: "application/pdf" });
  expect(sent.path.startsWith(`${uid}/`)).toBe(true);
  expect(writes("profile_private")[0].values).toEqual({ cv_path: sent.path });
});

test("refuse un fichier qui n'est pas un CV", async () => {
  open("/account/profile");
  await sendCv(new File(["x"], "virus.exe", { type: "application/x-msdownload" }));
  expect(await screen.findByText(/Fichier refusé/)).toBeInTheDocument();
  expect(calls.some((c) => c.kind === "upload")).toBe(false);
});

const other = "00000000-0000-4000-8000-000000000002";

test("consulter un autre profil compte une vue et cache les coordonnées", async () => {
  tables.profiles = [{ id: other, first_name: "Moussa", availability: "immediate", is_public: true }];
  tables.profile_private = [];
  open(`/profiles/${other}`);
  expect(await screen.findByRole("heading", { level: 1, name: "Moussa" }, wait)).toBeInTheDocument();
  await waitFor(() =>
    expect(calls).toContainEqual({
      kind: "rpc",
      name: "record_profile_view",
      args: { target_profile: other },
    }),
  );
  expect(screen.queryByText("a@x.co")).not.toBeInTheDocument();
});

test.each([other, "pas-un-identifiant"])("profil indisponible : %s", async (id) => {
  tables.profiles = [];
  open(`/profiles/${id}`);
  expect(await screen.findByText("Ce profil n’est pas disponible.", {}, wait)).toBeInTheDocument();
  expect(calls.some((c) => c.kind === "rpc")).toBe(false);
});
