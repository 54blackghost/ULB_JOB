import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { Button } from "../ui/button";
import { safeExternalUrl } from "../../features/jobs/store";
import { EntityForm } from "../../features/profile/EntityForm";
import { productsKey, updatePrice, useProducts } from "../../services/billing";
import {
  fetchSettings,
  settingsKey,
  thresholdKey,
  updateSettings,
  usePremiumThreshold,
} from "../../services/site";
import { QueryState } from "../layout/Workspace";
import { AdminLayout } from "./admin-layout";

const fields = [
  ["contact_email", "Email de contact", "email"],
  ["whatsapp_url", "Lien WhatsApp", "url"],
  ["linkedin_url", "Lien LinkedIn", "url"],
];

const SettingsForm = ({ initial }) => {
  const queryClient = useQueryClient();
  const [settings, setSettings] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const clean = Object.fromEntries(fields.map(([key]) => [key, settings[key]?.trim() || null]));
    if (
      fields.some(([key, , type]) => type === "url" && clean[key] && !safeExternalUrl(clean[key]))
    ) {
      toast.error("Les liens doivent être des adresses http ou https valides.");
      return;
    }
    setBusy(true);
    try {
      await updateSettings(clean);
      await queryClient.invalidateQueries({ queryKey: settingsKey });
      toast.success("Paramètres enregistrés.");
    } catch (error) {
      console.error(error);
      toast.error("Les paramètres n’ont pas pu être enregistrés.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="max-w-2xl" onSubmit={submit}>
      <h2 className="font-extrabold mb-6">Liens et coordonnées</h2>
      {fields.map(([key, label, type]) => (
        <div className="mb-5" key={key}>
          <label className="form-label" htmlFor={key}>
            {label}
          </label>
          <input
            id={key}
            className="field"
            type={type}
            value={settings[key] ?? ""}
            onChange={(e) => setSettings({ ...settings, [key]: e.target.value })}
          />
        </div>
      ))}
      <Button type="submit" disabled={busy}>
        <Save />
        Enregistrer
      </Button>
    </form>
  );
};

const amount = (name, label, hint) => ({
  name,
  label,
  hint,
  type: "number",
  required: true,
  min: 100,
  max: 10_000_000,
  step: 1,
});
const priceFields = [
  amount("cv", "Création d’un CV (FCFA)"),
  amount("starter", "Starter, par mois (FCFA)"),
  amount("pro", "Pro, par mois (FCFA)"),
  amount(
    "threshold",
    "Seuil des offres Premium (FCFA)",
    "Salaire mensuel à partir duquel une offre devient Premium. Les offres existantes sont reclassées. Seuls les salaires en XAF, XOF et EUR sont comparés.",
  ),
];

const PricesForm = () => {
  const queryClient = useQueryClient();
  const products = useProducts();
  const threshold = usePremiumThreshold();
  return (
    <section className="mt-12 max-w-2xl border-t border-border pt-8">
      <h2 className="mb-6 font-extrabold">Tarifs et offres Premium</h2>
      <QueryState query={products}>
        {(list) => (
          <QueryState query={threshold}>
            {(minimum) => (
              <EntityForm
                id="prices"
                fields={priceFields}
                initial={{
                  threshold: minimum,
                  ...Object.fromEntries(Object.values(list).map((p) => [p.id, p.amount])),
                }}
                onSubmit={async ({ threshold: next, ...prices }) => {
                  for (const [id, value] of Object.entries(prices))
                    if (value !== list[id].amount) await updatePrice(id, value);
                  if (next !== minimum) await updateSettings({ premium_salary_min: next });
                  await Promise.all(
                    [productsKey, thresholdKey, ["jobs"]].map((queryKey) =>
                      queryClient.invalidateQueries({ queryKey }),
                    ),
                  );
                  toast.success("Tarifs enregistrés.");
                }}
              />
            )}
          </QueryState>
        )}
      </QueryState>
    </section>
  );
};

export const AdminSettings = () => {
  const query = useQuery({ queryKey: settingsKey, queryFn: fetchSettings });
  return (
    <AdminLayout title="Paramètres">
      {query.isPending ? (
        <p role="status">Chargement…</p>
      ) : query.isError ? (
        <div role="alert">
          <p className="mb-3">Impossible de charger les paramètres.</p>
          <Button onClick={() => void query.refetch()}>Réessayer</Button>
        </div>
      ) : (
        <>
          <SettingsForm initial={query.data} />
          <PricesForm />
        </>
      )}
    </AdminLayout>
  );
};

export default AdminSettings;
