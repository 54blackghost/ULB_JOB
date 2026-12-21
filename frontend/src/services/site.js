import { useQuery } from "@tanstack/react-query";
import { supabase } from "../lib/supabase-client";
import { unwrap } from "./errors";

const defaultSettings = {
  contact_email: null,
  whatsapp_url: null,
  linkedin_url: null,
};

export const settingsKey = ["public", "settings"];

export const fetchSettings = async () =>
  unwrap(
    await supabase
      .from("site_settings")
      .select("contact_email, whatsapp_url, linkedin_url")
      .single(),
  );

/** Paramètres publics du site, avec des valeurs de repli si Supabase ne répond pas. */
export const useSettings = () => {
  const query = useQuery({ queryKey: settingsKey, queryFn: fetchSettings, staleTime: 5 * 60_000 });
  return { ...defaultSettings, ...query.data };
};

export const thresholdKey = ["public", "premium-threshold"];

/** Salaire mensuel, en FCFA, à partir duquel une offre devient Premium. */
export const usePremiumThreshold = () =>
  useQuery({
    queryKey: thresholdKey,
    staleTime: 5 * 60_000,
    queryFn: async () =>
      unwrap(await supabase.from("site_settings").select("premium_salary_min").single())
        .premium_salary_min,
  });

export const updateSettings = async (settings) => {
  const rows = unwrap(
    await supabase.from("site_settings").update(settings).eq("id", true).select("id"),
  );
  // Sans droit suffisant, RLS ne renvoie pas d'erreur mais zéro ligne modifiée.
  if (!rows.length) throw new Error("Modification non autorisée.");
};

export const subscribeNewsletter = async (email) =>
  unwrap(await supabase.rpc("subscribe_newsletter", { subscriber_email: email }));

export const sendContactMessage = async (message) =>
  unwrap(await supabase.from("contact_messages").insert(message));

export const listSubscribers = async (from, to) => {
  const { data, error, count } = await supabase
    .from("newsletter_subscribers")
    .select("id, email, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);
  if (error) throw error;
  return { rows: data, count };
};

export const listContactMessages = async (from, to) => {
  const { data, error, count } = await supabase
    .from("contact_messages")
    .select("*", { count: "exact" })
    .order("is_handled")
    .order("created_at", { ascending: false })
    .range(from, to);
  if (error) throw error;
  return { rows: data, count };
};

export const setMessageHandled = async (id, isHandled) =>
  unwrap(await supabase.from("contact_messages").update({ is_handled: isHandled }).eq("id", id));
