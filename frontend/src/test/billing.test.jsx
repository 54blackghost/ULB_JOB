import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, test, vi } from "vitest";
import { calls, reads, results, session, tables, uid } from "./fake-supabase";

vi.mock("../lib/supabase-client", () => import("./fake-supabase"));

import App from "../App";
import { Toaster } from "../components/ui/sonner";
import { AuthProvider } from "../context/AuthContext";
import { contactLine, fromProfile, sections } from "../features/cv/content";
import { makePdf, pdfFile, toPdfText } from "../features/cv/pdf";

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
const find = (role, name) => screen.findByRole(role, { name }, wait);
const choose = async (plan) => {
  const button = await find("button", `Choisir ${plan}`);
  await waitFor(() => expect(button).toBeEnabled());
  fireEvent.click(button);
};
const called = (name) => calls.filter((c) => c.name === name);
const billing = (values) => ({
  data: {
    plan: "free", ends_at: null, cv_credits: 0,
    coaching_total: 0, coaching_used: 0, coaching_renews_at: null, ...values,
  },
});
const locked = {
  slug: "directeur-1", title: "Directeur financier", city: "Douala", country: "Cameroun",
  contract_type: "CDI", category: "Emploi", published_at: "2026-12-18T10:00:00Z", total: 4,
};
const paymentId = "11111111-1111-4111-8111-111111111111";
const payment = {
  id: paymentId, product: "cv", amount: 1500, currency: "XAF", status: "pending",
  created_at: "2026-12-18T10:00:00Z", item: { label: "Création d'un CV" },
};

beforeEach(() => {
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  for (const store of [tables, results]) for (const key of Object.keys(store)) delete store[key];
  calls.length = 0;
  reads.length = 0;
  session.user = { id: uid, email: "a@x.co" };
  tables.user_roles = [{ role: "candidate", is_suspended: false }];
  tables.products = [
    { id: "cv", label: "CV", amount: 1500, currency: "XAF" },
    { id: "starter", label: "Starter", amount: 5000, currency: "XAF" },
    { id: "pro", label: "Pro", amount: 10000, currency: "XAF" },
  ];
  results.get_my_billing = billing();
});

test("les tarifs viennent de la base et un visiteur doit se connecter pour payer", async () => {
  session.user = null;
  open("/pricing");
  expect(await screen.findByText(/10\s000 FCFA/, {}, wait)).toBeInTheDocument();
  expect(screen.getByText(/5\s000 FCFA/)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Choisir Pro" })).toHaveAttribute("href", "/login");
});

test("un achat refusé affiche le message du serveur", async () => {
  results.payments = {
    data: null,
    error: { context: Response.json({ error: "Les formules sont réservées aux comptes candidats." }) },
  };
  open("/pricing");
  await choose("Starter");
  expect(
    await screen.findByText("Les formules sont réservées aux comptes candidats.", {}, wait),
  ).toBeInTheDocument();
  expect(called("payments")[0].args.body).toEqual({ action: "checkout", product: "starter" });
});

test("une adresse de paiement étrangère aux prestataires n'est jamais ouverte", async () => {
  results.payments = { data: { payment_id: paymentId, checkout_url: "https://pay.saspay.me.evil.co/x" } };
  open("/pricing");
  await choose("Pro");
  expect(
    await screen.findByText("La page de paiement n’a pas pu être ouverte.", {}, wait),
  ).toBeInTheDocument();
});

test("« Créer mon CV » demande le paiement, puis le CV payé se crée depuis le profil", async () => {
  const view = open("/account/cv");
  expect(await find("button", "Payer et créer mon CV")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: /Créer un CV : 1\s500 FCFA/ })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Créer mon CV" })).toBeNull();
  view.unmount();

  results.get_my_billing = billing({ cv_credits: 1 });
  results.create_resume = { data: "cv1" };
  tables.profiles = [{ id: uid, first_name: "Awa", last_name: "Ngo", headline: "Comptable" }];
  tables.profile_private = [{ phone: "690" }];
  tables.resumes = [{ id: "cv1", title: "CV", content: { full_name: "Awa Ngo" } }];
  open("/account/cv");
  fireEvent.click(await find("button", "Créer mon CV"));
  expect(await find("region", "Aperçu du CV")).toHaveTextContent("Awa Ngo");
  expect(called("create_resume")[0].args.resume_content).toMatchObject({
    full_name: "Awa Ngo",
    headline: "Comptable",
    phone: "690",
    email: "a@x.co",
  });
});

test("l'éditeur met l'aperçu à jour et enregistre", async () => {
  tables.resumes = [{ id: "cv1", title: "CV", content: { full_name: "Awa" } }];
  open("/account/cv/cv1");
  fireEvent.change(await screen.findByLabelText("Nom affiché", {}, wait), { target: { value: "Awa Ngo" } });
  fireEvent.click(screen.getByRole("button", { name: "Ajouter une expérience" }));
  fireEvent.change(screen.getByLabelText("Poste"), { target: { value: "Comptable" } });
  expect(screen.getByRole("region", { name: "Aperçu du CV" })).toHaveTextContent("Awa Ngo");
  expect(screen.getByRole("region", { name: "Aperçu du CV" })).toHaveTextContent("Comptable");
  fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
  await waitFor(() =>
    expect(calls.find((c) => c.table === "resumes")).toMatchObject({
      kind: "update",
      filters: { id: "cv1" },
      values: { content: { full_name: "Awa Ngo", experiences: [{ title: "Comptable" }] } },
    }),
  );
});

test("le retour de paiement attend la confirmation du serveur", async () => {
  tables.payments = [payment];
  results.payments = { data: { status: "pending" } };
  open(`/payment?id=${paymentId}?reference=x`);
  expect(await screen.findByText("Paiement en cours de vérification", {}, wait)).toBeInTheDocument();
  await waitFor(() => expect(called("payments")).toHaveLength(1));
  expect(screen.queryByText("Paiement confirmé")).toBeNull();
  results.payments = { data: { status: "paid" } };
  await waitFor(() => expect(screen.getByRole("button", { name: "Vérifier maintenant" })).toBeEnabled());
  fireEvent.click(screen.getByRole("button", { name: "Vérifier maintenant" }));
  expect(await screen.findByText("Paiement confirmé", {}, wait)).toBeInTheDocument();
});

test("une offre Premium montre un aperçu verrouillé, sans entreprise ni description", async () => {
  results.get_locked_jobs = { data: [locked] };
  const view = open("/jobs");
  expect(await find("heading", "4 offres Premium")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Voir les formules" })).toHaveAttribute("href", "/pricing");
  view.unmount();
  open("/jobs/directeur-1");
  expect(await find("heading", "Cette offre est réservée aux abonnés")).toBeInTheDocument();
  expect(called("get_locked_jobs").at(-1).args.job_slug).toBe("directeur-1");
  expect(screen.queryByText(/POSTULER/)).toBeNull();
});

test("Starter affiche le domaine fixé pour l'abonnement", async () => {
  results.get_my_billing = billing({ plan: "starter", ends_at: "2027-01-20T10:00:00Z", sector: "Santé et social" });
  results.get_my_dashboard = { data: { completion: 45, completion_details: {}, skills_count: 1 } };
  open("/account");
  expect(await screen.findByText("Santé et social", {}, wait)).toBeInTheDocument();
});

test("l'accompagnement est réservé à Pro et suit les heures restantes", async () => {
  const view = open("/account/coaching");
  expect(await find("link", "Passer au Pro")).toBeInTheDocument();
  view.unmount();
  results.get_my_billing = billing({ plan: "pro", coaching_total: 10, coaching_used: 7.5 });
  open("/account/coaching");
  expect(await screen.findByText(/2,5 h sur 10 h disponibles/, {}, wait)).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Ton besoin *"), { target: { value: "Préparer un entretien" } });
  fireEvent.change(screen.getByLabelText("Téléphone ou WhatsApp *"), { target: { value: "690000000" } });
  fireEvent.click(screen.getByRole("button", { name: "Envoyer ma demande" }));
  await waitFor(() =>
    expect(called("request_coaching")[0].args).toEqual({
      request_topic: "Préparer un entretien",
      request_contact: "690000000",
      request_hours: 1,
    }),
  );
});

test("l'administration modifie les prix et voit les paiements", async () => {
  tables.user_roles = [{ role: "admin", is_suspended: false }];
  tables.site_settings = [{ premium_salary_min: 150000 }];
  tables.payments = [{ ...payment, customer_email: "client@x.co" }];
  const view = open("/admin/payments");
  expect(await screen.findByText("client@x.co", {}, wait)).toBeInTheDocument();
  view.unmount();
  open("/admin/settings");
  fireEvent.change(await screen.findByLabelText(/Création d’un CV/, {}, wait), { target: { value: "2000" } });
  fireEvent.click(screen.getAllByRole("button", { name: "Enregistrer" }).at(-1));
  await waitFor(() =>
    expect(calls).toEqual([
      { table: "products", kind: "update", values: { amount: 2000 }, filters: { id: "cv" } },
    ]),
  );
});

test("le PDF reprend l'aperçu, passe sur plusieurs pages et garde les accents", () => {
  const cv = {
    ...fromProfile(
      { profile: { first_name: "Élodie", last_name: "Ŋgɔ" }, experiences: [], education: [], skills: [], languages: [] },
      "e@x.co",
    ),
    experiences: Array.from({ length: 25 }, (_, i) => ({
      title: `Poste ${i}`, company_name: "Éco", start_date: "2020-01-01", description: "Missions ".repeat(40),
    })),
    languages: [{ language: "Français", level: "native" }],
  };
  expect(sections(cv).map((s) => s.title)).toEqual(["Expériences professionnelles", "Langues"]);
  expect(contactLine(cv)).toBe("e@x.co");
  expect(toPdfText("Élodie Ŋgɔ́ — l’été 😀\nœuvre")).toBe("Élodie Ngo — l’été \nœuvre");
  expect(makePdf(cv).getNumberOfPages()).toBeGreaterThan(2);
  expect(pdfFile(cv)).toMatchObject({ name: "CV-Elodie-Ngo.pdf", type: "application/pdf" });
  expect(makePdf({}).getNumberOfPages()).toBe(1);
});
