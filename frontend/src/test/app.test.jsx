import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, test, vi } from "vitest";

// Supabase est simulé : aucun test ne touche la vraie base.
const { state, auth, rpc } = vi.hoisted(() => ({ state: {}, auth: {}, rpc: vi.fn() }));

vi.mock("../lib/supabase-client", () => {
  const result = (table) => {
    if (table === "user_roles") return state.account;
    if (table === "profiles") return { data: { first_name: "Awa" }, error: null };
    return { data: {}, error: null };
  };
  const from = (table) => {
    const query = {};
    for (const m of ["select", "eq", "insert", "update", "order", "range"]) query[m] = () => query;
    query.single = () => Promise.resolve(result(table));
    query.then = (ok, ko) => Promise.resolve(result(table)).then(ok, ko);
    return query;
  };
  return { openedFromInvalidLink: false, supabase: { auth, rpc, from } };
});

import App from "../App";
import { AuthProvider } from "../context/AuthContext";

const session = { user: { id: "u1", email: "awa@example.com" } };

const open = (path) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter initialEntries={[path]}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );

const login = (role, extra) => {
  state.session = session;
  state.account = { data: { role, is_suspended: false, ...extra }, error: null };
};

beforeEach(() => {
  localStorage.clear();
  state.session = null;
  state.account = { data: null, error: new Error("compte introuvable") };
  auth.onAuthStateChange = (callback) => {
    state.emit = callback;
    queueMicrotask(() => callback("INITIAL_SESSION", state.session));
    return { data: { subscription: { unsubscribe: () => {} } } };
  };
  auth.signInWithPassword = vi.fn();
  auth.signUp = vi.fn();
  auth.resetPasswordForEmail = vi.fn().mockResolvedValue({ error: null });
  rpc.mockReset();
  rpc.mockImplementation((name) =>
    Promise.resolve({
      data: name === "get_my_dashboard" ? { completion: 45, skills_count: 3 } : null,
      error: null,
    }),
  );
});

const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const wait = { timeout: 10000 };

test("un visiteur est renvoyé vers la connexion depuis /admin", async () => {
  open("/admin");
  expect(await screen.findByText("Heureux de te retrouver.", {}, wait)).toBeInTheDocument();
});

test("un candidat n'accède pas à l'administration", async () => {
  login("candidate");
  open("/admin/users");
  expect(await screen.findByText("Accès refusé", {}, wait)).toBeInTheDocument();
});

test("un admin suspendu n'accède pas à l'administration", async () => {
  login("admin", { is_suspended: true });
  open("/admin");
  expect(await screen.findByText("Accès refusé", {}, wait)).toBeInTheDocument();
});

test("un rôle illisible ne donne jamais accès", async () => {
  state.session = session;
  open("/admin");
  expect(await screen.findByText("Vérification impossible", {}, wait)).toBeInTheDocument();
});

test("un admin accède au tableau de bord", async () => {
  login("admin");
  open("/admin");
  expect(await screen.findByRole("heading", { name: "Vue d’ensemble" }, wait)).toBeInTheDocument();
});

test("la connexion envoie les identifiants puis ouvre la page demandée", async () => {
  auth.signInWithPassword.mockImplementation(async () => {
    login("admin");
    state.emit("SIGNED_IN", session);
    return { error: null };
  });
  open("/admin/jobs");
  await screen.findByText("Heureux de te retrouver.", {}, wait);
  type("Adresse email", "awa@example.com");
  type("Mot de passe", "secret-123");
  fireEvent.click(screen.getByRole("button", { name: /Se connecter/ }));
  expect(
    await screen.findByRole("heading", { name: "Gestion des offres" }, wait),
  ).toBeInTheDocument();
  expect(auth.signInWithPassword).toHaveBeenCalledWith({
    email: "awa@example.com",
    password: "secret-123",
  });
});

test("un mauvais mot de passe affiche un message clair", async () => {
  auth.signInWithPassword.mockResolvedValue({ error: { code: "invalid_credentials" } });
  open("/login");
  await screen.findByText("Heureux de te retrouver.", {}, wait);
  fireEvent.submit(screen.getByLabelText("Adresse email").closest("form"));
  expect(await screen.findByRole("alert")).toHaveTextContent("Email ou mot de passe incorrect.");
});

const fillSignup = (confirm) => {
  fireEvent.click(screen.getByRole("radio", { name: /Recruteur/ }));
  type("Prénom", "Awa");
  type("Nom", "Diop");
  type("Adresse email", "awa@example.com");
  type("Mot de passe", "secret-123");
  type("Confirmer le mot de passe", confirm);
  fireEvent.click(screen.getByRole("button", { name: /Créer mon compte/ }));
};

test("l'inscription transmet le type de compte et demande la confirmation", async () => {
  auth.signUp.mockResolvedValue({ data: { session: null }, error: null });
  open("/signin");
  await screen.findByText("Ton prochain chapitre commence ici.", {}, wait);
  fillSignup("secret-123");
  expect(await screen.findByRole("status")).toHaveTextContent("Vérifie ta boîte email");
  expect(auth.signUp.mock.calls[0][0].options.data).toEqual({
    role: "recruiter",
    first_name: "Awa",
    last_name: "Diop",
  });
});

test("l'inscription refuse deux mots de passe différents", async () => {
  open("/signin");
  await screen.findByText("Ton prochain chapitre commence ici.", {}, wait);
  fillSignup("autre-chose");
  expect(await screen.findByRole("alert")).toHaveTextContent("ne correspondent pas");
  expect(auth.signUp).not.toHaveBeenCalled();
});

test("le mot de passe oublié envoie la demande", async () => {
  open("/forgot-password");
  await screen.findByText("Mot de passe oublié", {}, wait);
  type("Adresse email", "awa@example.com");
  fireEvent.click(screen.getByRole("button", { name: /Envoyer le lien/ }));
  expect(await screen.findByRole("status")).toHaveTextContent("tu recevras un lien");
});

test("un lien de récupération sans session est refusé", async () => {
  open("/reset-password");
  expect(await screen.findByText(/Lien de récupération invalide/, {}, wait)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /Enregistrer le mot de passe/ })).toBeDisabled();
});

test("le compte affiche le profil et change le type de compte", async () => {
  login("candidate");
  open("/account");
  expect(await screen.findByText("Bonjour Awa", {}, wait)).toBeInTheDocument();
  expect(await screen.findByText("45 %")).toBeInTheDocument();
  type("Type de compte", "company");
  fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
  await waitFor(() =>
    expect(rpc).toHaveBeenCalledWith("set_my_account_type", { new_role: "company" }),
  );
});

test("un clic sur une offre ouvre son détail", async () => {
  open("/jobs");
  fireEvent.click(await screen.findByRole("link", { name: "UI/UX Designer" }, wait));
  expect(await screen.findByText("Tes missions", {}, wait)).toBeInTheDocument();
});

test.each([
  ["/stages", 2],
  ["/freelance", 2],
  ["/remote", 3],
  ["/jobs?category=Bourses", 1],
])("%s applique son filtre", async (path, count) => {
  open(path);
  expect(
    await screen.findByText(new RegExp(`^${count} opportunité`), {}, wait),
  ).toBeInTheDocument();
});

test("un conseil affiche son contenu", async () => {
  open("/career-advice/construire-un-cv");
  expect(
    await screen.findByRole("heading", { level: 1, name: /met ton talent/ }, wait),
  ).toBeInTheDocument();
});

test.each(["/nimporte", "/admin/inconnu"])("%s affiche une page introuvable", async (path) => {
  login("admin");
  open(path);
  expect(await screen.findByText("Page introuvable", {}, wait)).toBeInTheDocument();
});
