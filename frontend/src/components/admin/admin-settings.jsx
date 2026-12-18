import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Save, RotateCcw } from "lucide-react";
import { Button } from "../../components/ui/button";
import { dataService, useData, safeExternalUrl } from "../../features/jobs/store";
import { AdminLayout } from "../../components/admin/admin-layout";
import { guarded } from "../../components/admin/guarded";
import { ConfirmModal } from "../../components/admin/confirm-modal";


export const AdminSettings = () => {
  const { data, ready } = useData();
  const [settings, setSettings] = useState(data.settings);
  const [confirm, setConfirm] = useState(null);
  useEffect(() => {
    if (ready) setSettings(data.settings);
  }, [ready, data.settings]);
  return (
    <AdminLayout title="Paramètres">
      <form
        className="max-w-2xl"
        onSubmit={(e) => {
          e.preventDefault();
          if (
            Object.entries(settings).some(
              ([key, value]) => key !== "contactEmail" && value && !safeExternalUrl(value),
            )
          ) {
            toast.error("Les liens doivent être des adresses http ou https valides.");
            return;
          }
          guarded(() => dataService.update((d) => ({ ...d, settings })), "Paramètres enregistrés.");
        }}
      >
        <h2 className="font-extrabold mb-6">Liens et coordonnées</h2>
        {(
          [
            ["cvUrl", "CV_BUILDER_URL — Service externe de création de CV"],
            ["contactEmail", "Email de contact"],
            ["whatsapp", "Lien WhatsApp"],
            ["linkedin", "Lien LinkedIn"],
          ] 
        ).map(([key, label]) => (
          <div className="mb-5" key={key}>
            <label className="form-label" htmlFor={key}>
              {label}
            </label>
            <input
              id={key}
              className="field"
              type={key === "contactEmail" ? "email" : "url"}
              value={settings[key]}
              onChange={(e) => setSettings((s) => ({ ...s, [key]: e.target.value }))}
            />
          </div>
        ))}
        <Button type="submit">
          <Save />
          Enregistrer les paramètres
        </Button>
      </form>
      <section className="border-t border-border mt-10 pt-8">
        <h2 className="font-extrabold mb-3">Réinitialiser la démonstration</h2>
        <p className="text-sm text-muted-foreground mb-5">
          Restaure les offres initiales et efface les modifications, les inscriptions et les
          paramètres locaux.
        </p>
        <Button
          variant="destructive"
          onClick={() =>
            setConfirm({
              title: "Réinitialiser toutes les données ?",
              text: "Toutes vos modifications et inscriptions locales seront supprimées. Cette action ne peut pas être annulée.",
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
}

export default AdminSettings;
