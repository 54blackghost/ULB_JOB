import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, test, vi } from "vitest";
import { calls, channels, emit, session, tables, uid } from "./fake-supabase";

vi.mock("../lib/supabase-client", () => import("./fake-supabase"));

import App from "../App";
import { Toaster } from "../components/ui/sonner";
import { AuthProvider } from "../context/AuthContext";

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
const writes = () => calls.filter((c) => c.table === "notifications");
const notification = {
  id: "n1",
  type: "application_status",
  title: "Tu es présélectionné(e)",
  body: "UI/UX Designer",
  link: "/account/applications",
  read_at: null,
  created_at: "2026-12-18T10:00:00Z",
};

beforeEach(() => {
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  for (const key of Object.keys(tables)) delete tables[key];
  calls.length = 0;
  session.user = { id: uid, email: "a@x.co" };
  tables.user_roles = [{ role: "candidate", is_suspended: false }];
  tables.notifications = [notification];
});

test("la cloche compte les notifications non lues et ouvre la liste", async () => {
  open("/contact");
  fireEvent.click(await screen.findByRole("link", { name: "Notifications, 1 non lue" }, wait));
  expect(await screen.findByText("UI/UX Designer", {}, wait)).toBeInTheDocument();
});

test("un visiteur n'a ni cloche ni connexion temps réel", async () => {
  session.user = null;
  open("/contact");
  expect(await screen.findByRole("link", { name: "Connexion" }, wait)).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: /Notifications/ })).toBeNull();
  expect(channels.size).toBe(0);
});

test("ouvrir une notification la marque comme lue", async () => {
  open("/account/notifications");
  fireEvent.click(await screen.findByRole("link", { name: notification.title }, wait));
  expect(await screen.findByRole("heading", { name: "Mes candidatures" }, wait)).toBeInTheDocument();
  await waitFor(() =>
    expect(writes()[0]).toMatchObject({ kind: "update", filters: { id: "n1", read_at: null } }),
  );
  expect(writes()[0].values.read_at).toEqual(expect.any(String));
});

test("tout marquer comme lu, puis supprimer", async () => {
  open("/account/notifications");
  fireEvent.click(await screen.findByRole("button", { name: "Tout marquer comme lu" }, wait));
  await waitFor(() => expect(writes()[0]).toMatchObject({ kind: "update", filters: { read_at: null } }));
  fireEvent.click(await screen.findByRole("button", { name: `Supprimer : ${notification.title}` }, wait));
  await waitFor(() => expect(writes()[1]).toMatchObject({ kind: "delete", filters: { id: "n1" } }));
});

test("une notification reçue en direct s'affiche et met la cloche à jour", async () => {
  tables.notifications = [];
  const { unmount } = open("/contact");
  expect(await screen.findByRole("link", { name: "Notifications" }, wait)).toBeInTheDocument();
  await waitFor(() => expect(channels.size).toBe(1));
  expect([...channels][0].options.filter).toBe(`user_id=eq.${uid}`);
  tables.notifications = [notification];
  act(() => emit(notification));
  expect(await screen.findByText(notification.title, {}, wait)).toBeInTheDocument();
  expect(
    await screen.findByRole("link", { name: "Notifications, 1 non lue" }, wait),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Voir" }));
  expect(await screen.findByRole("heading", { name: "Mes candidatures" }, wait)).toBeInTheDocument();
  unmount();
  expect(channels.size).toBe(0);
});
