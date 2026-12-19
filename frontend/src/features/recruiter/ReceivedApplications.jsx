import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { QueryState, Workspace } from "../../components/layout/Workspace";
import { Button } from "../../components/ui/button";
import { useAuth } from "../../context/AuthContext";
import {
  addNote,
  applicationLabels,
  deleteNote,
  fetchReceivedApplications,
  recruiterStatuses,
  updateApplication,
} from "../../services/applications";
import { errorMessage } from "../../services/errors";
import { fetchJobRow } from "../../services/jobs";
import { displayDate } from "../jobs/store";
import { displayName } from "../profile/fields";
import { Avatar, CvButton } from "../profile/files";

const Notes = ({ application, run, userId }) => {
  const [body, setBody] = useState("");
  return (
    <details className="mt-5 border-t border-border pt-4 text-sm">
      <summary className="cursor-pointer font-semibold">
        Notes internes ({application.notes.length})
      </summary>
      <ul className="mt-3 grid gap-2">
        {application.notes.map((n) => (
          <li key={n.id} className="flex items-start justify-between gap-3 rounded-md bg-muted p-3">
            <p className="min-w-0 break-words whitespace-pre-line">
              {n.body}
              <span className="mt-1 block text-xs text-muted-foreground">
                {displayDate(n.created_at)}
              </span>
            </p>
            {n.author_id === userId && (
              <Button variant="ghost" size="icon" aria-label="Supprimer la note" onClick={() => void run(() => deleteNote(n.id), "Note supprimée.")}>
                <Trash2 />
              </Button>
            )}
          </li>
        ))}
      </ul>
      <form
        className="mt-3 flex flex-wrap gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!body.trim()) return;
          if (await run(() => addNote(application.id, userId, body.trim()), "Note ajoutée."))
            setBody("");
        }}
      >
        <input
          className="field min-w-0 flex-1 basis-52"
          aria-label="Nouvelle note"
          placeholder="Visible uniquement par les recruteurs"
          maxLength={3000}
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        <Button type="submit" variant="outline" className="h-11">
          Ajouter
        </Button>
      </form>
    </details>
  );
};

const ApplicationCard = ({ application: a, run, userId }) => {
  const withdrawn = a.status === "withdrawn";
  return (
    <li className="rounded-lg border border-border p-5">
      <div className="flex flex-wrap items-start gap-4">
        <Avatar url={a.candidate?.avatar_url} className="size-14" />
        <div className="min-w-0 flex-1 basis-48 break-words">
          <h2 className="font-bold">
            {a.candidate ? (
              <Link className="hover:underline" to={`/profiles/${a.candidate.id}`}>
                {displayName(a.candidate)}
              </Link>
            ) : (
              "Candidat"
            )}
          </h2>
          {a.candidate?.headline && <p className="text-sm">{a.candidate.headline}</p>}
          <p className="mt-1 text-xs text-muted-foreground">Reçue le {displayDate(a.created_at)}</p>
        </div>
        {withdrawn ? (
          <span className="tag">Candidature retirée</span>
        ) : (
          <select
            className="field w-auto!"
            aria-label={`Statut de ${a.candidate ? displayName(a.candidate) : "la candidature"}`}
            value={a.status}
            onChange={(e) =>
              void run(
                () => updateApplication(a.id, { status: e.target.value }),
                "Statut mis à jour. Le candidat est prévenu.",
              )
            }
          >
            {recruiterStatuses.map((s) => (
              <option key={s} value={s}>
                {applicationLabels[s]}
              </option>
            ))}
          </select>
        )}
      </div>
      {!withdrawn && (
        <>
          {a.cover_letter && (
            <p className="mt-4 text-sm leading-relaxed break-words whitespace-pre-line">
              {a.cover_letter}
            </p>
          )}
          {a.cv_path && (
            <div className="mt-4">
              <CvButton path={a.cv_path} />
            </div>
          )}
        </>
      )}
      <Notes application={a} run={run} userId={userId} />
    </li>
  );
};

export const ReceivedApplications = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("");
  const job = useQuery({ queryKey: ["jobs", "title", id], queryFn: () => fetchJobRow(id) });
  const query = useQuery({
    queryKey: ["applications", "received", id],
    queryFn: () => fetchReceivedApplications(id),
  });

  async function run(action, message) {
    try {
      await action();
      await queryClient.invalidateQueries({ queryKey: ["applications", "received", id] });
      toast.success(message);
      return true;
    } catch (e) {
      toast.error(errorMessage(e));
      return false;
    }
  }

  return (
    <Workspace eyebrow="ESPACE RECRUTEUR" title="Candidatures" text={job.data?.title}>
      <Link to="/recruiter" className="section-link mb-7">
        <ChevronLeft />
        Espace recruteur
      </Link>
      <QueryState query={query}>
        {(list) => {
          const shown = list.filter((a) => !status || a.status === status);
          return (
            <>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-bold">
                  {shown.length} candidature{shown.length > 1 ? "s" : ""}
                </p>
                <select
                  className="field w-auto!"
                  aria-label="Filtrer par statut"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="">Tous les statuts</option>
                  {Object.entries(applicationLabels).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              {shown.length ? (
                <ul className="grid gap-4">
                  {shown.map((a) => (
                    <ApplicationCard key={a.id} application={a} run={run} userId={user.id} />
                  ))}
                </ul>
              ) : (
                <p className="empty-state">Aucune candidature à afficher.</p>
              )}
            </>
          );
        }}
      </QueryState>
    </Workspace>
  );
};
export default ReceivedApplications;
