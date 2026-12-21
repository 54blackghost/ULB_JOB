import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { JobCard } from "../../components/jobs/JobCard";
import { QueryState } from "../../components/layout/Workspace";
import { applicationLabels, fetchMyApplications } from "../../services/applications";
import { fetchRecommendedJobs } from "../../services/jobs";
import { useNotifications } from "../../services/notifications";
import { displayDate } from "../jobs/store";

const Block = ({ title, to, children }) => (
  <section className="min-w-0 border-t border-border pt-8">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h2 className="font-extrabold">{title}</h2>
      <Link to={to} className="section-link" aria-label={`Tout voir : ${title}`}>
        Tout voir
        <ArrowRight />
      </Link>
    </div>
    {children}
  </section>
);

/** Trois premières lignes d'une liste, ou un message si elle est vide. */
const Rows = ({ items, empty, children }) =>
  items.length ? (
    <ul className="grid gap-3">
      {items.slice(0, 3).map((item) => (
        <li
          key={item.id}
          className="flex items-center justify-between gap-3 rounded-lg border border-border p-4 text-sm"
        >
          {children(item)}
        </li>
      ))}
    </ul>
  ) : (
    <p className="text-sm text-muted-foreground">{empty}</p>
  );

/** Suite du tableau de bord candidat : candidatures, notifications et offres conseillées. */
export const CandidateOverview = ({ userId }) => {
  const applications = useQuery({
    queryKey: ["applications", "mine", userId],
    queryFn: () => fetchMyApplications(userId),
  });
  const notifications = useNotifications(userId, 1);
  const jobs = useQuery({
    queryKey: ["jobs", "recommended", userId],
    queryFn: () => fetchRecommendedJobs(userId),
  });
  return (
    <>
      <div className="grid gap-9 lg:grid-cols-2">
        <Block title="Dernières candidatures" to="/account/applications">
          <QueryState query={applications}>
            {(list) => (
              <Rows items={list} empty="Tu n’as pas encore postulé.">
                {(a) => (
                  <>
                    <span className="min-w-0 break-words">
                      {a.job ? (
                        <Link className="font-semibold hover:underline" to={`/jobs/${a.job.slug}`}>
                          {a.job.title}
                        </Link>
                      ) : (
                        "Offre indisponible"
                      )}
                    </span>
                    <span className="tag shrink-0">{applicationLabels[a.status]}</span>
                  </>
                )}
              </Rows>
            )}
          </QueryState>
        </Block>
        <Block title="Dernières notifications" to="/account/notifications">
          <QueryState query={notifications}>
            {({ items }) => (
              <Rows items={items} empty="Aucune notification.">
                {(n) => (
                  <>
                    <span className={`min-w-0 break-words ${n.read_at ? "" : "font-bold"}`}>
                      {n.title}
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {displayDate(n.created_at)}
                    </span>
                  </>
                )}
              </Rows>
            )}
          </QueryState>
        </Block>
      </div>
      <Block title="Offres pour tes compétences" to="/jobs">
        <QueryState query={jobs}>
          {(list) =>
            list.length ? (
              <div className="job-grid">
                {list.map((job) => (
                  <JobCard key={job.id} job={job} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Aucune offre ne correspond pour le moment.{" "}
                <Link className="underline" to="/account/profile#competences">
                  Complète tes compétences
                </Link>{" "}
                pour recevoir de meilleures suggestions.
              </p>
            )
          }
        </QueryState>
      </Block>
    </>
  );
};
