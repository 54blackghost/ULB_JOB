import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft } from "lucide-react";
import { toast } from "sonner";
import { ConfirmModal } from "../../components/admin/confirm-modal";
import { JobCard } from "../../components/jobs/JobCard";
import { QueryState, Workspace } from "../../components/layout/Workspace";
import { Button } from "../../components/ui/button";
import { useAuth } from "../../context/AuthContext";
import {
  applicationLabels,
  canWithdraw,
  fetchMyApplications,
  updateApplication,
} from "../../services/applications";
import { errorMessage } from "../../services/errors";
import { fetchSavedJobs, setJobSaved } from "../../services/jobs";
import { displayDate, effectiveStatus } from "../jobs/store";
import { CvButton } from "../profile/files";

const Back = () => (
  <Link to="/account" className="section-link mb-7">
    <ChevronLeft />
    Mon compte
  </Link>
);
const Empty = ({ text }) => (
  <div className="empty-state">
    <p className="mb-5">{text}</p>
    <Button asChild>
      <Link to="/jobs">Explorer les offres</Link>
    </Button>
  </div>
);

export const MyApplications = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [confirm, setConfirm] = useState(null);
  const query = useQuery({
    queryKey: ["applications", "mine", user.id],
    queryFn: () => fetchMyApplications(user.id),
  });

  async function setStatus(application, status, message) {
    try {
      await updateApplication(application.id, { status });
      await queryClient.invalidateQueries({ queryKey: ["applications"] });
      toast.success(message);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <Workspace title="Mes candidatures" text="Suis l’avancement de chaque candidature.">
      <Back />
      <QueryState query={query}>
        {(list) =>
          list.length === 0 ? (
            <Empty text="Tu n’as pas encore postulé." />
          ) : (
            <ul className="grid gap-4">
              {list.map((a) => (
                <li key={a.id} className="rounded-lg border border-border p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 break-words">
                      <h2 className="font-bold">
                        {a.job ? (
                          <Link className="hover:underline" to={`/jobs/${a.job.slug}`}>
                            {a.job.title}
                          </Link>
                        ) : (
                          "Offre indisponible"
                        )}
                      </h2>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {a.job?.company && `${a.job.company.name} · `}Envoyée le{" "}
                        {displayDate(a.created_at)}
                      </p>
                    </div>
                    <span className={`tag ${["shortlisted", "accepted"].includes(a.status) ? "tag-new" : ""}`}>
                      {applicationLabels[a.status]}
                    </span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-3">
                    {a.cv_path && <CvButton path={a.cv_path}>CV envoyé</CvButton>}
                    {canWithdraw(a.status) && (
                      <Button
                        variant="ghost"
                        onClick={() =>
                          setConfirm({
                            title: "Retirer ta candidature ?",
                            text: "Le recruteur n’aura plus accès à ton CV ni à tes coordonnées.",
                            action: () => void setStatus(a, "withdrawn", "Candidature retirée."),
                          })
                        }
                      >
                        Retirer
                      </Button>
                    )}
                    {a.status === "withdrawn" &&
                      a.job &&
                      !a.job.application_url &&
                      !a.job.apply_instructions &&
                      effectiveStatus(a.job) === "published" && (
                        <Button
                          variant="outline"
                          onClick={() => void setStatus(a, "pending", "Candidature renvoyée.")}
                        >
                          Postuler à nouveau
                        </Button>
                      )}
                  </div>
                </li>
              ))}
            </ul>
          )
        }
      </QueryState>
      <ConfirmModal confirmation={confirm} close={() => setConfirm(null)} />
    </Workspace>
  );
};

export const SavedJobs = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["saved", user.id], queryFn: () => fetchSavedJobs(user.id) });

  async function remove(jobId) {
    try {
      await setJobSaved(user.id, jobId, false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["saved"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      ]);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <Workspace title="Offres enregistrées" text="Retrouve les opportunités qui t’intéressent.">
      <Back />
      <QueryState query={query}>
        {(list) =>
          list.length === 0 ? (
            <Empty text="Tu n’as pas encore enregistré d’offre." />
          ) : (
            <ul className="job-grid">
              {list.map(({ jobId, job }) => (
                <li key={jobId} className="min-w-0">
                  {job ? (
                    <JobCard job={job} />
                  ) : (
                    <p className="job-card text-sm">Cette offre n’est plus visible : elle est fermée ou réservée aux abonnés.</p>
                  )}
                  <Button variant="ghost" size="sm" className="mt-2" onClick={() => void remove(jobId)}>
                    Retirer des favoris
                  </Button>
                </li>
              ))}
            </ul>
          )
        }
      </QueryState>
    </Workspace>
  );
};
