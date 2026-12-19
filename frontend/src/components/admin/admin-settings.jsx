import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Save, RotateCcw } from "lucide-react";
import { Button } from "../ui/button";
import { dataService, safeExternalUrl } from "../../features/jobs/store";
import { fetchSettings, settingsKey, updateSettings } from "../../services/site";
import { AdminLayout } from "./admin-layout";
import { guarded } from "./guarded";
import { ConfirmModal } from "./confirm-modal";

const fields = [
  ["cv_builder_url", "Service externe de création de CV", "url"],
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

export const AdminSettings = () => {
  const query = useQuery({ queryKey: settingsKey, queryFn: fetchSettings });
  const [confirm, setConfirm] = useState(null);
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
        <SettingsForm initial={query.data} />
      )}
      <section className="border-t border-border mt-10 pt-8">
        <h2 className="font-extrabold mb-3">Réinitialiser les offres de démonstration</h2>
        <p className="text-sm text-muted-foreground mb-5">
          Restaure les offres fictives d’origine dans ce navigateur. La base de données n’est pas
          modifiée.
        </p>
        <Button
          variant="destructive"
          onClick={() =>
            setConfirm({
              title: "Réinitialiser les offres de démonstration ?",
              text: "Les offres, catégories et entreprises modifiées dans ce navigateur seront perdues. Cette action ne peut pas être annulée.",
              action: () => guarded(() => dataService.reset(), "Démonstration réinitialisée."),
            })
          }
        >
          <RotateCcw />
          Réinitialiser
        </Button>
      </section>
      <ConfirmModal confirmation={confirm} close={() => setConfirm(null)} />
    </AdminLayout>
  );
};

export default AdminSettings;
