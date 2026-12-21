import { useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Archive, Ban, Eye, FileText, Pencil, Send, Star, Trash2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmModal } from "../../components/admin/confirm-modal";
import { Button } from "../../components/ui/button";
import { errorMessage } from "../../services/errors";
import { deleteJob, saveJob } from "../../services/jobs";
import { displayDate, effectiveStatus, statusLabels, todayIso } from "./store";

const Action = ({ icon: Icon, label, job, iconClass, ...props }) => (
  <Button variant="ghost" size="icon" title={label} aria-label={`${label} ${job.title}`} {...props}>
    <Icon className={iconClass} />
  </Button>
);

/** Tableau de gestion. canManage(job) masque les actions qui seraient refusées par la base. */
export const JobTable = ({ jobs, basePath, admin = false, canManage = () => true }) => {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null);

  async function run(action, message) {
    setBusy(true);
    try {
      await action();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["jobs"] }),
        queryClient.invalidateQueries({ queryKey: ["public"] }),
      ]);
      toast.success(message);
    } catch (e) {
      toast.error(
        e?.code === "23503"
          ? "Cette offre a reçu des candidatures. Archive-la pour conserver leur historique."
          : errorMessage(e),
      );
    } finally {
      setBusy(false);
    }
  }
  const setStatus = (job, status, message) => {
    if (status === "published" && job.deadline && job.deadline < todayIso()) {
      toast.error("La date limite est dépassée. Modifie-la avant de publier.");
      return;
    }
    void run(() => saveJob({ status }, job.id), message);
  };

  const actions = (j) => {
    const suspended = j.status === "suspended";
    return (
      <>
        <Button variant="ghost" size="icon" asChild title="Modifier">
          <Link to={`${basePath}/${j.id}/edit`} aria-label={`Modifier ${j.title}`}>
            <Pencil />
          </Link>
        </Button>
        {!suspended &&
          (j.status === "published" ? (
            <Action job={j} icon={FileText} label="Dépublier" disabled={busy} onClick={() => setStatus(j, "draft", "Offre repassée en brouillon.")} />
          ) : (
            <Action job={j} icon={Send} label="Publier" disabled={busy} onClick={() => setStatus(j, "published", "Offre publiée.")} />
          ))}
        {!suspended && j.status !== "archived" && (
          <Action job={j} icon={Archive} label="Archiver" disabled={busy} onClick={() => setStatus(j, "archived", "Offre archivée.")} />
        )}
        {admin && (
          <>
            <Action
              job={j}
              icon={Star}
              iconClass={j.isFeatured ? "fill-primary text-primary" : ""}
              label={j.isFeatured ? "Retirer de la une" : "Mettre à la une"}
              disabled={busy}
              onClick={() => void run(() => saveJob({ is_featured: !j.isFeatured }, j.id), "Offre mise à jour.")}
            />
            {suspended ? (
              <Action job={j} icon={Undo2} label="Lever la suspension" disabled={busy} onClick={() => setStatus(j, "draft", "Suspension levée, offre en brouillon.")} />
            ) : (
              <Action job={j} icon={Ban} label="Suspendre" disabled={busy} onClick={() => setStatus(j, "suspended", "Offre suspendue.")} />
            )}
          </>
        )}
        {(admin || !suspended) && (
          <Action
            job={j}
            icon={Trash2}
            iconClass="text-destructive"
            label="Supprimer"
            disabled={busy}
            onClick={() =>
              setConfirm({
                title: "Supprimer cette offre ?",
                text: `« ${j.title} » sera définitivement supprimée.`,
                action: () => void run(() => deleteJob(j.id), "Offre supprimée."),
              })
            }
          />
        )}
      </>
    );
  };

  return (
    <>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Offre & entreprise</th>
              <th>Localisation</th>
              <th>Statut</th>
              <th>Publication</th>
              <th>Candidatures</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((j) => {
              const status = effectiveStatus(j);
              return (
                <tr key={j.id}>
                  <td>
                    <strong className="mb-1 block">{j.title}</strong>
                    {j.isPremium && <span className="tag tag-featured mb-1">Premium</span>}
                    <span className="block text-muted-foreground">{j.companyName}</span>
                  </td>
                  <td>
                    {j.city}
                    <span className="mt-1 block text-muted-foreground">{j.contractType}</span>
                  </td>
                  <td>
                    <span className={`tag ${status === "published" ? "tag-new" : ""}`}>
                      {statusLabels[status]}
                    </span>
                  </td>
                  <td className="whitespace-nowrap">
                    {j.publishedAt ? displayDate(j.publishedAt) : "Jamais publiée"}
                  </td>
                  <td>
                    {canManage(j) ? (
                      <Link className="underline" to={`/recruiter/jobs/${j.id}/applications`}>
                        {j.applicationsCount} candidature{j.applicationsCount > 1 ? "s" : ""}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" asChild title="Voir">
                        <Link to={`/jobs/${j.slug}`} aria-label={`Voir ${j.title}`}>
                          <Eye />
                        </Link>
                      </Button>
                      {canManage(j) && actions(j)}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {jobs.length === 0 && <div className="empty-state text-sm">Aucune offre à afficher.</div>}
      </div>
      <ConfirmModal confirmation={confirm} close={() => setConfirm(null)} />
    </>
  );
};
