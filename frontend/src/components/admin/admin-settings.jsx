import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { Button } from "../ui/button";
import { safeExternalUrl } from "../../features/jobs/store";
import { fetchSettings, settingsKey, updateSettings } from "../../services/site";
import { AdminLayout } from "./admin-layout";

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
    </AdminLayout>
  );
};

export default AdminSettings;
