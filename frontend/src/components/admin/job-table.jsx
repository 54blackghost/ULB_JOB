import { Link } from "react-router-dom";
import { useState } from "react";
import { z } from "zod";
import { Pencil, Trash2, Eye, Archive, Star, Send, FileText, X } from "lucide-react";
import { Button } from "../../components/ui/button";
import { JobCard } from "../../components/jobs/JobCard";
import {
  dataService,
  effectiveStatus,
  statusLabels,
  displayDate,
} from "../../features/jobs/store";
import { guarded } from "../../components/admin/guarded";
import { ConfirmModal } from "../../components/admin/confirm-modal";
//import { Confirmation } from "./confirm-modal";

export const JobTable = ({ jobs }) => {
  const [confirm, setConfirm] = useState(null);
  const [preview, setPreview] = useState(null);
  const update = (j, patch) =>
    guarded(
      () => dataService.saveJob({ ...j, ...patch, updatedAt: new Date().toISOString() }),
      "Offre mise à jour.",
    );
  return (
    <>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Offre & entreprise</th>
              <th>Localisation</th>
              <th>Catégorie / contrat</th>
              <th>Statut</th>
              <th>Publication</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((j) => (
              <tr key={j.id}>
                <td>
                  <strong className="block mb-1">{j.title}</strong>
                  <span className="text-muted-foreground">{j.companyName}</span>
                  {j.isFeatured && <Star className="inline ml-2 text-primary" size={12} />}
                </td>
                <td>
                  {j.city}
                  <span className="block text-muted-foreground mt-1">{j.country}</span>
                </td>
                <td>
                  {j.category}
                  <span className="block text-muted-foreground mt-1">{j.contractType}</span>
                </td>
                <td>
                  <span className={`tag ${effectiveStatus(j) === "published" ? "tag-new" : ""}`}>
                    {statusLabels[effectiveStatus(j)]}
                  </span>
                </td>
                <td className="whitespace-nowrap">{displayDate(j.publishedAt)}</td>
                <td>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Consulter ${j.title}`}
                      title="Consulter"
                      onClick={() => setPreview(j)}
                    >
                      <Eye />
                    </Button>
                    <Button variant="ghost" size="icon" asChild title="Modifier">
                      <Link
                        to="/admin/jobs/:id/edit"
                        params={{ id: j.id }}
                        aria-label={`Modifier ${j.title}`}
                      >
                        <Pencil />
                      </Link>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      title={j.status === "published" ? "Dépublier" : "Publier"}
                      aria-label={`${j.status === "published" ? "Dépublier" : "Publier"} ${j.title}`}
                      onClick={() =>
                        update(j, { status: j.status === "published" ? "draft" : "published" })
                      }
                    >
                      {j.status === "published" ? <FileText /> : <Send />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Archiver"
                      aria-label={`Archiver ${j.title}`}
                      onClick={() => update(j, { status: "archived" })}
                      disabled={j.status === "archived"}
                    >
                      <Archive />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      title={j.isFeatured ? "Retirer de la une" : "Mettre à la une"}
                      aria-label={`Mettre en avant ${j.title}`}
                      onClick={() => update(j, { isFeatured: !j.isFeatured })}
                    >
                      <Star className={j.isFeatured ? "fill-primary text-primary" : ""} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Supprimer"
                      aria-label={`Supprimer ${j.title}`}
                      onClick={() =>
                        setConfirm({
                          title: "Supprimer cette offre ?",
                          text: `« ${j.title} » sera définitivement supprimée du stockage local.`,
                          action: () =>
                            guarded(() => dataService.deleteJob(j.id), "Offre supprimée."),
                        })
                      }
                    >
                      <Trash2 className="text-destructive" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {jobs.length === 0 && (
          <div className="empty-state text-sm">Aucune offre ne correspond aux filtres.</div>
        )}
      </div>
      <ConfirmModal confirmation={confirm} close={() => setConfirm(null)} />
      {preview && (
        <div
          className="fixed inset-0 z-50 bg-navy/60 flex justify-center items-center p-5"
          onClick={() => setPreview(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Prévisualisation de l’offre"
            className="bg-background max-w-2xl w-full rounded-lg p-6 max-h-[85vh] overflow-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold">Prévisualisation</h2>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Fermer la prévisualisation"
                autoFocus
                onClick={() => setPreview(null)}
              >
                <X />
              </Button>
            </div>
            <JobCard job={preview} />
            <p className="text-sm leading-relaxed mt-5">{preview.description}</p>
            <p className="text-xs text-muted-foreground mt-4">
              Statut : {statusLabels[effectiveStatus(preview)]}
            </p>
            <Button variant="outline" className="mt-5" asChild>
              <Link to="/admin/jobs/$id/edit" params={{ id: preview.id }}>
                Modifier l’offre
                <Pencil />
              </Link>
            </Button>
          </div>
        </div>
      )}
    </>
  );
}

export default JobTable;
