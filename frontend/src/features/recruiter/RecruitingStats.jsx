import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { QueryState } from "../../components/layout/Workspace";
import {
  applicationLabels,
  fetchActiveApplications,
  fetchRecruitingStats,
} from "../../services/applications";
import { displayName } from "../profile/fields";
import { Avatar } from "../profile/files";
import { rankCandidates } from "./recruiting";

const labels = {
  published: "Offres ouvertes",
  received: "Candidatures reçues",
  pending: "À examiner",
  shortlisted: "Présélectionnés",
  accepted: "Acceptés",
};

const Candidate = ({ application: a }) => (
  <li className="flex items-start gap-3 rounded-lg border border-border p-4">
    <Avatar url={a.candidate.avatar_url} className="size-11" />
    <div className="min-w-0 flex-1 text-sm break-words">
      <Link className="font-bold hover:underline" to={`/profiles/${a.candidate.id}`}>
        {displayName(a.candidate)}
      </Link>
      <p className="mt-1">
        <Link className="underline" to={`/recruiter/jobs/${a.job_id}/applications`}>
          {a.job.title}
        </Link>
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <span className={`tag ${a.status === "shortlisted" ? "tag-new" : ""}`}>
          {applicationLabels[a.status]}
        </span>
        {a.wanted > 0 && (
          <span className="tag">
            {a.matches}/{a.wanted} compétence{a.wanted > 1 ? "s" : ""}
          </span>
        )}
      </div>
    </div>
  </li>
);

/** Chiffres clés et candidats à regarder en premier. */
export const RecruitingStats = ({ companies }) => {
  const companyIds = companies.map((c) => c.id);
  const stats = useQuery({
    queryKey: ["applications", "stats", companyIds],
    queryFn: () => fetchRecruitingStats(companyIds),
  });
  const active = useQuery({
    queryKey: ["applications", "active", companyIds],
    queryFn: () => fetchActiveApplications(companyIds),
  });
  return (
    <>
      <div className="mb-12">
        <QueryState query={stats}>
          {(data) => (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {Object.entries(labels).map(([key, label]) => (
                <div className="stat-card" key={key}>
                  <p>{label}</p>
                  <strong>{data[key]}</strong>
                </div>
              ))}
            </div>
          )}
        </QueryState>
      </div>
      <section className="mb-12">
        <h2 className="text-lg font-extrabold">Candidats intéressants</h2>
        <p className="mt-1 mb-5 text-sm text-muted-foreground">
          Présélectionnés, ou avec des compétences demandées dans l’offre.
        </p>
        <QueryState query={active}>
          {(list) => {
            const best = rankCandidates(list).slice(0, 6);
            return best.length ? (
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {best.map((a) => (
                  <Candidate key={a.id} application={a} />
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                Aucun candidat à mettre en avant pour le moment.
              </p>
            );
          }}
        </QueryState>
      </section>
    </>
  );
};
