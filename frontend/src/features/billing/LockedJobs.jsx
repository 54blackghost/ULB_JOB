import { Link } from "react-router-dom";
import { ChevronLeft, Lock, MapPin } from "lucide-react";
import { Button } from "../../components/ui/button";
import { useLockedJobs } from "../../services/jobs";
import { displayDate } from "../jobs/store";

const LockedJobCard = ({ job }) => (
  <article className="job-card">
    <div className="flex items-start justify-between gap-3">
      <span className="company-avatar">
        <Lock className="size-5" aria-hidden />
      </span>
      <span className="tag tag-featured">Premium</span>
    </div>
    <h3>
      <Link to={`/jobs/${job.slug}`}>{job.title}</Link>
    </h3>
    <p className="mt-1 text-xs text-muted-foreground">Entreprise visible avec un abonnement</p>
    <div className="job-meta mt-4">
      <MapPin />
      {job.city}, {job.country}
    </div>
    <div className="mt-3 flex flex-wrap gap-2">
      <span className="tag">{job.contract_type}</span>
      <span className="tag">{job.category}</span>
    </div>
  </article>
);

/** Offres Premium verrouillées. Rien ne s'affiche pour un abonné Pro ou sans résultat. */
export const LockedJobs = ({ filters, size = 3 }) => {
  const jobs = useLockedJobs(filters, size).data ?? [];
  if (!jobs.length) return null;
  const { total } = jobs[0];
  return (
    <section className="mt-10 border-t border-border pt-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-extrabold">
            {total} offre{total > 1 ? "s" : ""} Premium
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Pro les ouvre toutes. Starter ouvre celles de ton domaine.
          </p>
        </div>
        <Button asChild>
          <Link to="/pricing">Voir les formules</Link>
        </Button>
      </div>
      <div className="job-grid">
        {jobs.map((job) => (
          <LockedJobCard key={job.slug} job={job} />
        ))}
      </div>
    </section>
  );
};

/** Page d'une offre Premium pour une personne dont la formule ne l’ouvre pas. */
export const LockedJobDetail = ({ job }) => (
  <>
    <section className="page-title">
      <div className="page-width">
        <Link to="/jobs" className="section-link mb-6">
          <ChevronLeft />
          Toutes les opportunités
        </Link>
        <div className="mb-3 flex flex-wrap gap-2">
          <span className="tag tag-featured">Premium</span>
          <span className="tag">{job.category}</span>
          <span className="tag">{job.contract_type}</span>
        </div>
        <h1 className="break-words">{job.title}</h1>
        <p>
          {job.city}, {job.country} · Publiée le {displayDate(job.published_at)}
        </p>
      </div>
    </section>
    <div className="page-width section">
      <div className="mx-auto max-w-lg text-center">
        <Lock className="mx-auto size-10 text-muted-foreground" aria-hidden />
        <h2 className="mt-5 text-xl font-extrabold">Cette offre est réservée aux abonnés</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Pro ouvre toutes les offres Premium, Starter celles de ton domaine. Tu vois alors
          l’entreprise et la description complète, et tu peux postuler.
        </p>
        <Button asChild className="mt-6 h-11">
          <Link to="/pricing">Voir les formules</Link>
        </Button>
      </div>
    </div>
  </>
);
