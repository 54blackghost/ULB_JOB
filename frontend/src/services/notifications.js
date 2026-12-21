import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { supabase } from "../lib/supabase-client";
import { unwrap } from "./errors";

export const NOTIFICATIONS_PAGE = 20;

export const useUnreadCount = (userId) =>
  useQuery({
    queryKey: ["notifications", userId, "unread"],
    enabled: !!userId,
    queryFn: async () => {
      const { count, error } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .is("read_at", null);
      if (error) throw error;
      return count ?? 0;
    },
  });

export const useNotifications = (userId, page) =>
  useQuery({
    queryKey: ["notifications", userId, "list", page],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data, count, error } = await supabase
        .from("notifications")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .order("id")
        .range((page - 1) * NOTIFICATIONS_PAGE, page * NOTIFICATIONS_PAGE - 1);
      // Page vidée par des suppressions.
      if (error?.code === "PGRST103") return { items: [], count: 0 };
      if (error) throw error;
      return { items: data, count };
    },
  });

// RLS limite déjà ces requêtes aux notifications de la personne connectée.
export const markRead = async (id) =>
  unwrap(
    await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", id)
      .is("read_at", null),
  );

export const markAllRead = async () =>
  unwrap(
    await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .is("read_at", null),
  );

export const deleteNotification = async (id) =>
  unwrap(await supabase.from("notifications").delete().eq("id", id));

/**
 * Écoute les nouvelles notifications en temps réel. Renvoie la fonction d'arrêt.
 * onConnect est aussi appelé après une coupure réseau, pour rattraper ce qui a été manqué.
 */
export const listenToNotifications = (userId, onInsert, onConnect) => {
  // Nom unique : un canal en cours de fermeture ne doit pas être réutilisé.
  const channel = supabase
    .channel(`notifications-${crypto.randomUUID()}`)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
      ({ new: notification }) => onInsert(notification),
    )
    .subscribe((status) => {
      if (status === "SUBSCRIBED") onConnect();
    });
  return () => void supabase.removeChannel(channel);
};
