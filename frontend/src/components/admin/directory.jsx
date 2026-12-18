import { useState } from "react";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Save } from "lucide-react";
import { Button } from "../../components/ui/button";
import {
  dataService,
  useData,
  slugify,
  safeExternalUrl,
  countries,
} from "../../features/jobs/store";
import { AdminLayout } from "../../components/admin/admin-layout";
import { guarded } from "../../components/admin/guarded";
import { ConfirmModal } from "../../components/admin/confirm-modal";

export const Directory = ({ type }) => {
  const { data } = useData();
  const isCategory = type === "categories";
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [country, setCountry] = useState("Cameroun");
  const [website, setWebsite] = useState("");
  const [confirm, setConfirm] = useState(null);
  const entries = isCategory ? data.categories : data.companies;
  const clear = () => {
    setEditing(null);
    setName("");
    setCountry("Cameroun");
    setWebsite("");
  };
  const submit = (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      toast.error("Le nom doit contenir au moins 2 caractères.");
      return;
    }
    if (entries.some((c) => c.id !== editing && c.name.toLowerCase() === trimmed.toLowerCase())) {
      toast.error("Ce nom existe déjà.");
      return;
    }
    if (!isCategory && website && !safeExternalUrl(website)) {
      toast.error("L’adresse du site doit commencer par http ou https.");
      return;
    }
    guarded(() => {
      const id = editing || crypto.randomUUID();
      const oldName = entries.find((c) => c.id === id)?.name;
      dataService.update((d) =>
        isCategory
          ? {
              ...d,
              categories: editing
                ? d.categories.map((c) =>
                    c.id === id ? { id, name: trimmed, slug: slugify(trimmed) } : c,
                  )
                : [...d.categories, { id, name: trimmed, slug: slugify(trimmed) }],
              jobs: oldName
                ? d.jobs.map((j) => (j.category === oldName ? { ...j, category: trimmed } : j))
                : d.jobs,
            }
          : {
              ...d,
              companies: editing
                ? d.companies.map((c) =>
                    c.id === id ? { id, name: trimmed, country, website } : c,
                  )
                : [...d.companies, { id, name: trimmed, country, website }],
              jobs: oldName
                ? d.jobs.map((j) =>
                    j.companyName === oldName ? { ...j, companyName: trimmed } : j,
                  )
                : d.jobs,
            },
      );
      clear();
    }, "Répertoire mis à jour.");
  };
  return (
    <AdminLayout title={isCategory ? "Catégories d’opportunités" : "Entreprises et organismes"}>
      <p className="text-sm text-muted-foreground mb-5">
        {isCategory
          ? "Les catégories organisent les offres et les filtres publics."
          : "Un répertoire de saisie, sans compte entreprise ni publication autonome."}
      </p>
      <form
        onSubmit={submit}
        className="flex flex-wrap gap-3 items-end border-y border-border py-6 mb-6"
      >
        <div className="flex-1 min-w-44">
          <label className="form-label" htmlFor="entry-name">
            {isCategory ? "Nom de la catégorie" : "Nom de l’organisme"}
          </label>
          <input
            id="entry-name"
            className="field"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        {!isCategory && (
          <>
            <div>
              <label className="form-label" htmlFor="entry-country">
                Pays
              </label>
              <select
                id="entry-country"
                className="field"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
              >
                {countries.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="flex-1 min-w-44">
              <label className="form-label" htmlFor="entry-website">
                Site web (facultatif)
              </label>
              <input
                id="entry-website"
                className="field"
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>
          </>
        )}
        <Button type="submit" className="h-11">
          {editing ? <Save /> : <Plus />}
          {editing ? "Enregistrer" : "Ajouter"}
        </Button>
        {editing && (
          <Button type="button" variant="outline" className="h-11" onClick={clear}>
            Annuler
          </Button>
        )}
      </form>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Nom</th>
              <th>{isCategory ? "Offres associées" : "Pays"}</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((c) => (
              <tr key={c.id}>
                <td className="font-bold">{c.name}</td>
                <td>
                  {isCategory
                    ? data.jobs.filter((j) => j.category === c.name).length
                    : c.country}
                </td>
                <td>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Modifier ${c.name}`}
                      title="Modifier"
                      onClick={() => {
                        setEditing(c.id);
                        setName(c.name);
                        if (!isCategory) {
                          setCountry(c.country);
                          setWebsite(c.website);
                        }
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Supprimer ${c.name}`}
                      title="Supprimer"
                      onClick={() => {
                        const inUse = data.jobs.some((j) =>
                          isCategory ? j.category === c.name : j.companyName === c.name,
                        );
                        if (inUse) {
                          toast.error(
                            "Cet élément est utilisé par une offre. Modifiez ou supprimez d’abord les offres associées.",
                          );
                          return;
                        }
                        setConfirm({
                          title: `Supprimer ${c.name} ?`,
                          text: "Cette suppression est définitive dans votre navigateur.",
                          action: () =>
                            guarded(
                              () =>
                                dataService.update((d) =>
                                  isCategory
                                    ? {
                                        ...d,
                                        categories: d.categories.filter((e) => e.id !== c.id),
                                      }
                                    : { ...d, companies: d.companies.filter((e) => e.id !== c.id) },
                                ),
                              "Élément supprimé.",
                            ),
                        });
                      }}
                    >
                      <Trash2 className="text-destructive" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {entries.length === 0 && <p className="empty-state">Le répertoire est vide.</p>}
      </div>
      <ConfirmModal confirmation={confirm} close={() => setConfirm(null)} />
    </AdminLayout>
  );
}

export default Directory;
