import { Link } from "react-router-dom";
import { ArrowUpRight, Clock3, MapPin, Sparkles } from "lucide-react";

import { displayDate, effectiveStatus } from "../../features/jobs/store";
import { CompanyLogo } from "../../features/recruiter/CompanyLogo";

export function JobCard({ job }) {
  const status = effectiveStatus(job);
  const recent =
    status === "published" && (Date.now() - Date.parse(job.publishedAt)) / 86400000 < 7;

  return (
    <article className={`job-card ${job.isFeatured ? "featured" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <CompanyLogo company={{ name: job.companyName, logo_url: job.companyLogo }} />
        <div className="flex flex-wrap justify-end gap-1">
          {status === "expired" ? (
            <span className="tag">Expirée</span>
          ) : recent ? (
            <span className="tag tag-new">Nouveau</span>
          ) : null}
          {job.isPremium && <span className="tag tag-featured">Premium</span>}
          {job.isUrgent && <span className="tag text-destructive">Urgent</span>}
          {job.isFeatured && (
            <span className="tag tag-featured">
              <Sparkles size={10} />À la une
            </span>
          )}
        </div>
      </div>
      <h3>
        <Link to={`/jobs/${job.slug}`}>
          {job.title}
        </Link>
      </h3>
      <p className="mt-1 text-xs text-muted-foreground">{job.companyName}</p>
      <div className="job-meta mt-4">
        <MapPin />
        {job.city}, {job.country}
      </div>
      <div className="flex flex-wrap gap-2 mt-3">
        <span className="tag">{job.contractType}</span>
        <span className="tag">{job.category}</span>
        {job.locationType !== "Sur site" && <span className="tag">{job.locationType}</span>}
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-border mt-5 pt-4">
        <span className="job-meta">
          <Clock3 />
          {displayDate(job.publishedAt)}
        </span>
        <Link className="section-link" to={`/jobs/${job.slug}`}>
          Voir l’offre
          <ArrowUpRight />
        </Link>
      </div>
      {job.deadline && (
        <p className="text-[10px] text-muted-foreground mt-3">
          Date limite : {displayDate(job.deadline)}
        </p>
      )}
    </article>
  );
}
