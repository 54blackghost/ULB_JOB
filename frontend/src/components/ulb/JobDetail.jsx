import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Banknote,
  BriefcaseBusiness,
  ChevronLeft,
  Clock3,
  Copy,
  Laptop,
  Linkedin,
  MapPin,
  Send,
  Target,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "../../components/ui/button";
import { displayDate, effectiveStatus, statusLabels } from "../../features/jobs/store";
import { LockedJobDetail } from "../../features/billing/LockedJobs";
import { ApplyPanel, SaveButton } from "../../features/applications/ApplyPanel";
import { ReportButton } from "../../features/reports/ReportButton";
import { CompanyLogo } from "../../features/recruiter/CompanyLogo";
import { useAuth } from "../../context/AuthContext";
import { fetchJobBySlug, useLockedJobs, usePublicJobs } from "../../services/jobs";

import { JobCard } from "../../components/jobs/JobCard";
import { PublicLayout } from "../layout/PublicLayout";
import { QueryState } from "../layout/Workspace";

const List = ({ items }) => (
  <ul>
    {items.map((item, i) => (
      <li key={i}>{item}</li>
    ))}
  </ul>
);

const salary = ({ salaryMin, salaryMax, currency }) => {
  const [min, max] = [salaryMin, salaryMax].map((n) => n?.toLocaleString("fr-FR"));
  if (min && max) return `${min === max ? min : `${min} – ${max}`} ${currency}`;
  if (min) return `À partir de ${min} ${currency}`;
  return max && `Jusqu’à ${max} ${currency}`;
};

const Similar = ({ job }) => {
  const query = usePublicJobs({ category: job.category }, 1, 4);
  const jobs = (query.data?.jobs ?? []).filter((j) => j.id !== job.id).slice(0, 3);
  if (!jobs.length) return null;
  return (
    <section className="section bg-muted">
      <div className="page-width">
        <div className="section-heading">
          <h2>D’autres opportunités pour toi</h2>
        </div>
        <div className="job-grid">
          {jobs.map((j) => (
            <JobCard job={j} key={j.id} />
          ))}
        </div>
      </div>
    </section>
  );
};

/** Offre invisible : soit Premium (aperçu verrouillé), soit vraiment indisponible. */
const Unavailable = ({ slug }) => (
  <QueryState query={useLockedJobs({ slug }, 1)}>
    {([locked]) =>
      locked ? (
        <LockedJobDetail job={locked} />
      ) : (
        <div className="empty-state">
          <h1 className="text-2xl font-bold">Cette offre n’est pas disponible.</h1>
          <Button asChild className="mt-5">
            <Link to="/jobs">Toutes les opportunités</Link>
          </Button>
        </div>
      )
    }
  </QueryState>
);

export const JobDetail = ({ slug }) => {
  const { user, ready } = useAuth();
  // La clé contient le visiteur : un brouillon n'est visible que de son entreprise.
  const query = useQuery({
    queryKey: ["jobs", "detail", user?.id ?? "anon", slug],
    queryFn: () => fetchJobBySlug(slug),
    enabled: ready,
  });
  return (
    <PublicLayout>
      <QueryState query={query}>
        {(job) =>
          job ? (
            <JobContent job={job} />
          ) : (
            <Unavailable slug={slug} />
          )
        }
      </QueryState>
    </PublicLayout>
  );
};

const JobContent = ({ job }) => {
  const status = effectiveStatus(job);
  const share = (platform) => {
    const url = encodeURIComponent(window.location.href);
    const dest =
      platform === "whatsapp"
        ? `https://wa.me/?text=${encodeURIComponent(job.title + " — ULB JOB ")}${url}`
        : `https://www.linkedin.com/sharing/share-offsite/?url=${url}`;
    window.open(dest, "_blank", "noopener,noreferrer");
  };

  return (
    <>
      <section className="page-title">
        <div className="page-width">
          <Link to="/jobs" className="section-link mb-6">
            <ChevronLeft />
            Toutes les opportunités
          </Link>
          <div className="flex items-start gap-5">
            <CompanyLogo company={{ name: job.companyName, logo_url: job.companyLogo }} />
            <div className="min-w-0 break-words">
              <div className="flex flex-wrap gap-2 mb-3">
                <span className="tag">{job.category}</span>
                {status !== "published" && (
                  <span className="tag text-destructive">Offre {statusLabels[status].toLowerCase()}</span>
                )}
                {job.isPremium && <span className="tag tag-featured">Premium</span>}
                {job.isUrgent && <span className="tag text-destructive">Urgent</span>}
                {job.isFeatured && <span className="tag tag-featured">À la une</span>}
              </div>
              <h1>{job.title}</h1>
              <p>
                {job.companySlug ? (
                  <Link className="underline" to={`/companies/${job.companySlug}`}>
                    {job.companyName}
                  </Link>
                ) : (
                  job.companyName
                )}{" "}
                · {job.city}, {job.country}
              </p>
            </div>
          </div>
        </div>
      </section>
      <div className="page-width detail-layout">
        <article className="prose-job">
          {job.imageUrl && (
            <a href={job.imageUrl} target="_blank" rel="noopener noreferrer" className="mb-8 block">
              <img
                src={job.imageUrl}
                alt={`Visuel de l’annonce : ${job.title}`}
                className="max-h-[36rem] w-full rounded-lg border border-border bg-muted object-contain"
              />
            </a>
          )}
          <h2>À propos de cette opportunité</h2>
          <p className="break-words whitespace-pre-line">{job.description}</p>
          {job.responsibilities.length > 0 && (
            <>
              <h2>Tes missions</h2>
              <List items={job.responsibilities} />
            </>
          )}
          {job.requirements.length > 0 && (
            <>
              <h2>Le profil recherché</h2>
              <List items={job.requirements} />
            </>
          )}
          {job.requiredSkills.length > 0 && (
            <>
              <h2>Compétences recherchées</h2>
              <div className="flex flex-wrap gap-2">
                {job.requiredSkills.map((skill) => (
                  <span className="tag break-all" key={skill}>
                    {skill}
                  </span>
                ))}
              </div>
            </>
          )}
          {job.benefits && (
            <>
              <h2>Ce que nous proposons</h2>
              <p className="break-words whitespace-pre-line">{job.benefits}</p>
            </>
          )}
          {job.address && (
            <>
              <h2>Informations complémentaires</h2>
              <p>{job.address}</p>
            </>
          )}
          {job.contactEmail && (
            <p className="mt-4">
              Contact :{" "}
              <a className="underline" href={`mailto:${job.contactEmail}`}>
                {job.contactEmail}
              </a>
            </p>
          )}
        </article>
        <aside className="detail-aside">
          <h2 className="font-extrabold text-lg mb-6">L’essentiel</h2>
          {[
            [MapPin, "Localisation", `${job.city}, ${job.country}`],
            [BriefcaseBusiness, "Contrat", job.contractType],
            [Laptop, "Mode de travail", job.locationType],
            [Users, "Expérience", job.experienceLevel ?? "Non précisée"],
            [Banknote, "Salaire", salary(job) ?? "Non précisé"],
            [Clock3, "Publication", displayDate(job.publishedAt)],
            [Target, "Date limite", displayDate(job.deadline)],
          ].map(([Icon, label, value]) => {
            return (
              <div className="flex gap-3 mb-5" key={String(label)}>
                <Icon className="text-muted-foreground mt-1" size={17} />
                <div>
                  <p className="text-[11px] text-muted-foreground">{String(label)}</p>
                  <p className="text-sm font-semibold mt-1">{String(value)}</p>
                </div>
              </div>
            );
          })}
          <ApplyPanel job={job} />
          <div className="mt-3">
            <SaveButton jobId={job.id} />
          </div>
          <div className="border-t border-border mt-6 pt-5">
            <p className="text-xs font-bold mb-3">Partager cette opportunité</p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="icon"
                aria-label="Partager sur WhatsApp"
                title="Partager sur WhatsApp"
                onClick={() => share("whatsapp")}
              >
                <Send />
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label="Partager sur LinkedIn"
                title="Partager sur LinkedIn"
                onClick={() => share("linkedin")}
              >
                <Linkedin />
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label="Copier le lien"
                title="Copier le lien"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(window.location.href);
                    toast.success("Lien copié.");
                  } catch {
                    toast.error("Le lien n’a pas pu être copié.");
                  }
                }}
              >
                <Copy />
              </Button>
            </div>
          </div>
          <div className="mt-5">
            <ReportButton type="job" id={job.id} />
          </div>
        </aside>
      </div>
      <Similar job={job} />
    </>
  );
};

export default JobDetail;
