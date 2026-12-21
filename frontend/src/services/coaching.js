import { supabase } from "../lib/supabase-client";
import { unwrap } from "./errors";

export const coachingStatuses = {
  open: "En attente",
  scheduled: "Planifié",
  done: "Terminé",
  cancelled: "Annulé",
};

export const fetchMyCoaching = async (userId) =>
  unwrap(
    await supabase
      .from("coaching_requests")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
  );

export const requestCoaching = async ({ topic, contact, hours }) =>
  unwrap(
    await supabase.rpc("request_coaching", {
      request_topic: topic,
      request_contact: contact,
      request_hours: hours,
    }),
  );

export const cancelCoaching = async (id) =>
  unwrap(await supabase.rpc("cancel_coaching", { request: id }));

// ---------------------------------------------------------------- administration

export const listCoaching = async (status, from, to) => {
  const { data, error, count } = await supabase
    .from("coaching_requests")
    .select("*, member:profiles(id, first_name, last_name, professional_name)", { count: "exact" })
    .eq("status", status)
    .order("created_at", { ascending: status === "open" })
    .order("id")
    .range(from, to);
  if (error) throw error;
  return { rows: data, count };
};

export const updateCoaching = async (id, values) =>
  unwrap(await supabase.from("coaching_requests").update(values).eq("id", id).select("id").single());

export const hoursText = (hours) => `${Number(hours).toLocaleString("fr-FR")} h`;
