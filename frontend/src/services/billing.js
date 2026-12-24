import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase-client";
import { UserError, unwrap } from "./errors";

export const planLabels = { free: "Free", starter: "Starter", pro: "Pro" };
export const paymentLabels = { pending: "En attente", paid: "Payé", failed: "Non abouti" };

export const price = (amount, currency = "XAF") =>
  `${Number(amount).toLocaleString("fr-FR")} ${["XAF", "XOF"].includes(currency) ? "FCFA" : currency}`;

export const productsKey = ["public", "products"];

/** Prix affichés, indexés par produit (cv, starter, pro). Le montant payé est fixé par la base. */
export const useProducts = () =>
  useQuery({
    queryKey: productsKey,
    staleTime: 5 * 60_000,
    queryFn: async () =>
      Object.fromEntries(
        unwrap(await supabase.from("products").select("id, label, amount, currency")).map((p) => [p.id, p]),
      ),
  });

export const updatePrice = async (id, amount) =>
  unwrap(await supabase.from("products").update({ amount }).eq("id", id).select("id").single());

/** Formule, CV à créer et heures d'accompagnement du membre connecté. */
export const useBilling = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["billing", user?.id],
    enabled: !!user,
    queryFn: async () => unwrap(await supabase.rpc("get_my_billing")),
  });
};

// ---------------------------------------------------------------- paiement

// L'Edge Function parle au prestataire (Notch Pay en test, SasPay en production) : aucune clé de paiement n'existe dans le site.
const callPayments = async (body) => {
  const { data, error } = await supabase.functions.invoke("payments", { body });
  if (!error) return data;
  const detail = await error.context?.json?.().catch(() => null);
  if (detail?.error) throw new UserError(detail.error);
  console.error(error);
  throw new UserError("Le paiement est momentanément indisponible. Réessaie plus tard.");
};

const providerHosts = ["saspay.me", "notchpay.co"];
const isProviderUrl = (value) => {
  try {
    const { protocol, hostname } = new URL(value);
    return protocol === "https:" && providerHosts.some((h) => hostname === h || hostname.endsWith(`.${h}`));
  } catch {
    return false;
  }
};

/** Prépare l'achat et renvoie l'adresse à ouvrir : page du prestataire, ou suivi si c'est déjà payé. */
export const startCheckout = async (product) => {
  const { payment_id, checkout_url, status } = await callPayments({ action: "checkout", product });
  if (status === "paid") return `/payment?id=${payment_id}`;
  if (!isProviderUrl(checkout_url)) throw new UserError("La page de paiement n’a pas pu être ouverte.");
  return checkout_url;
};

export const checkPayment = async (id) =>
  (await callPayments({ action: "status", payment_id: id })).status;

export const fetchPayment = async (id) =>
  unwrap(
    await supabase
      .from("payments")
      .select("id, product, amount, currency, status, checkout_url, item:products(label)")
      .eq("id", id)
      .maybeSingle(),
  );

export const fetchMyPayments = async (userId) =>
  unwrap(
    await supabase
      .from("payments")
      .select("id, amount, currency, status, created_at, item:products(label)")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(10),
  );

export const listPayments = async (status, from, to) => {
  let query = supabase
    .from("payments")
    .select(
      "id, customer_email, amount, currency, status, created_at, provider_reference, item:products(label)",
      { count: "exact" },
    );
  if (status) query = query.eq("status", status);
  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .order("id")
    .range(from, to);
  if (error) throw error;
  return { rows: data, count };
};
