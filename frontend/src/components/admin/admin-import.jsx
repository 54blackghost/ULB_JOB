import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleCheck, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { listCompanies } from "../../services/companies";
import { useAuth } from "../../context/AuthContext";
import { saveJobWithImage, useCategories } from "../../services/jobs";
import { usePremiumThreshold } from "../../services/site";
import { jobFields, validateJob } from "../../features/jobs/JobEditor";
import { onlyLinks, parseAnnouncement } from "../../features/jobs/import";
import { EntityForm } from "../../features/profile/EntityForm";
import { QueryState } from "../layout/Workspace";
import { Button } from "../ui/button";
import { AdminLayout } from "./admin-layout";

const actions = [
  { value: "published", label: "Publier l’offre" },
  { value: "draft", label: "Enregistrer comme brouillon" },
];

/** Une offre détectée : formulaire prérempli, puis lien vers l'offre enregistrée. */
const Draft = ({ number, draft, companies, categories, threshold, onDone, onDrop }) => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  if (draft.saved)
    return (
      <div role="status" className="flex flex-wrap items-center gap-3 rounded-lg bg-muted p-4 text-sm">
        <CircleCheck className="size-5 text-success" aria-hidden />
        <strong>{draft.values.title}</strong>
        {draft.saved.status === "published" ? "publiée." : "enregistrée en brouillon."}
        <Link className="underline" to={`/admin/jobs/${draft.saved.id}/edit`}>
          Modifier
        </Link>
        {draft.saved.status === "published" && (
          <Link className="underline" to={`/jobs/${draft.saved.slug}`}>
            Voir l’offre
          </Link>
        )}
      </div>
    );
  return (
    <section className="rounded-lg border border-border p-5" aria-labelledby={`draft-${number}`}>
      <h2 id={`draft-${number}`} className="mb-4 font-extrabold">
        Offre {number} : {draft.values.title || "sans intitulé"}
      </h2>
      {draft.warnings.length > 0 && (
        <ul className="mb-5 space-y-1 rounded-lg bg-muted p-4 text-sm">
          {draft.warnings.map((warning) => (
            <li key={warning} className="flex gap-2">
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              {warning}
            </li>
          ))}
        </ul>
      )}
      <EntityForm
        id={`draft-${number}`}
        fields={jobFields({ companies, categories, admin: true, threshold })}
        initial={draft.values}
        actions={actions}
        validate={validateJob}
        onCancel={onDrop}
        cancelLabel="Ignorer cette offre"
        onSubmit={async (values, status) => {
          const saved = await saveJobWithImage({ ...values, status }, undefined, user.id);
          await Promise.all([
            queryClient.invalidateQueries({ queryKey: ["jobs"] }),
            queryClient.invalidateQueries({ queryKey: ["public"] }),
          ]);
          toast.success(status === "published" ? "Offre publiée." : "Brouillon enregistré.");
          onDone({ ...saved, status });
        }}
      />
    </section>
  );
};

/** Colle une annonce trouvée ailleurs : une offre préremplie par poste, à vérifier. */
export const AdminImport = () => {
  const [text, setText] = useState("");
  const [drafts, setDrafts] = useState(null);
  const companies = useQuery({
    queryKey: ["companies", "all"],
    queryFn: () => listCompanies("", 0, 999),
  });
  const categories = useCategories();
  const threshold = usePremiumThreshold().data;
  const update = (index, patch) =>
    setDrafts((list) => list.map((d, i) => (i === index ? { ...d, ...patch } : d)));

  return (
    <AdminLayout title="Importer une annonce">
      <QueryState query={companies}>
        {({ rows }) => (
          <QueryState query={categories}>
            {(list) => (
              <>
                <form
                  className="mb-8"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const found = parseAnnouncement(text, { categories: list, companies: rows });
                    setDrafts(found.map((d) => ({ ...d, key: crypto.randomUUID() })));
                  }}
                >
                  <label className="form-label" htmlFor="announcement">
                    Annonce à importer
                  </label>
                  <textarea
                    id="announcement"
                    className="field"
                    rows={12}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Colle ici le texte de l’annonce : WhatsApp, Facebook, LinkedIn, email…"
                    aria-describedby="announcement-hint"
                  />
                  <p id="announcement-hint" className="mt-1 text-xs text-muted-foreground">
                    Une offre est préparée pour chaque poste. Rien n’est enregistré avant ta
                    validation.
                  </p>
                  <Button type="submit" className="mt-4" disabled={!text.trim()}>
                    Analyser l’annonce
                  </Button>
                </form>

                {drafts && !drafts.length && (
                  <p role="alert" className="text-sm">
                    {onlyLinks(text)
                      ? "Un lien seul ne peut pas être lu : LinkedIn, Facebook et les autres réseaux bloquent la lecture automatique. Ouvre la publication, copie tout son texte et colle-le ici. Enregistre son image pour l’ajouter à l’offre."
                      : "Aucune offre trouvée dans ce texte."}
                  </p>
                )}
                {drafts?.length > 0 && (
                  <div className="space-y-6">
                    <p role="status" className="text-sm">
                      {drafts.length} offre{drafts.length > 1 ? "s" : ""} détectée
                      {drafts.length > 1 ? "s" : ""}. Vérifie chaque champ, surtout l’entreprise, puis
                      publie. L’entreprise est facultative, et tu peux ajouter l’image de
                      l’annonce dans chaque offre.
                    </p>
                    {drafts.map((draft, i) => (
                      <Draft
                        key={draft.key}
                        number={i + 1}
                        draft={draft}
                        companies={rows}
                        categories={list}
                        threshold={threshold}
                        onDone={(saved) => update(i, { saved })}
                        onDrop={() => setDrafts((all) => all.filter((_, j) => j !== i))}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </QueryState>
        )}
      </QueryState>
    </AdminLayout>
  );
};
export default AdminImport;
