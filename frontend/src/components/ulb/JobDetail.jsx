import { Link } from "react-router-dom";
import {
  ArrowUpRight,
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
import {
  canApply,
  displayDate,
  effectiveStatus,
  isPublicJob,
  safeExternalUrl,
  useData,
} from "../../features/jobs/store";

import { JobCard } from "../../components/jobs/JobCard";
import { PublicLayout } from "../layout/PublicLayout";

export const JobDetail = ({ slug }) => {
  const { data, ready } = useData();
  const job = data.jobs.find((j) => j.slug === slug && isPublicJob(j));

  if (!ready)
    return (
      <PublicLayout>
        <div className="page-width section">
          <div className="h-72 animate-pulse bg-muted" />
        </div>
      </PublicLayout>
    );
  if (!job)
    return (
      <PublicLayout>
        <div className="empty-state">
          <h1 className="text-2xl font-bold">Cette offre n’est pas disponible.</h1>
          <Button asChild className="mt-5">
            <Link to="/jobs">Toutes les opportunités</Link>
          </Button>
        </div>
      </PublicLayout>
    );

  const expired = effectiveStatus(job) === "expired";
  const share = (platform) => {
    const url = encodeURIComponent(window.location.href);
    const dest =
      platform === "whatsapp"
        ? `https://wa.me/?text=${encodeURIComponent(job.title + " — ULB JOB ")}${url}`
        : `https://www.linkedin.com/sharing/share-offsite/?url=${url}`;
    window.open(dest, "_blank", "noopener,noreferrer");
  };
  const similar = data.jobs
    .filter(
      (j) =>
        isPublicJob(j) &&
        j.id !== job.id &&
        (j.category === job.category || j.country === job.country),
    )
    .slice(0, 3);

  return (
    <PublicLayout>
      <section className="page-title">
        <div className="page-width">
          <Link to="/jobs" className="section-link mb-6">
            <ChevronLeft />
            Toutes les opportunités
          </Link>
          <div className="flex items-start gap-5">
            <div className="company-avatar">
              {job.companyName
                .split(" ")
                .map((s) => s[0])
                .slice(0, 2)
                .join("")}
            </div>
            <div>
              <div className="flex gap-2 mb-3">
                <span className="tag">{job.category}</span>
                {expired && <span className="tag text-destructive">Offre expirée</span>}
                {job.isFeatured && <span className="tag tag-featured">À la une</span>}
              </div>
              <h1>{job.title}</h1>
              <p>
                {job.companyName} · {job.city}, {job.country}
              </p>
            </div>
          </div>
        </div>
      </section>
      <div className="page-width detail-layout">
        <article className="prose-job">
          <p className="demo-notice">
            {job.id.startsWith("demo-")
              ? "Annonce fictive de démonstration. Aucun recrutement réel ni candidature active."
              : "Annonce enregistrée localement dans la démonstration."}
          </p>
          <h2>À propos de cette opportunité</h2>
          <p>{job.description}</p>
          <h2>Tes missions</h2>
          <ul>
            {job.responsibilities.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
          <h2>Le profil recherché</h2>
          <p>{job.experienceLevel}</p>
          <ul>
            {job.requirements.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
          {job.benefits && (
            <>
              <h2>Ce que nous proposons</h2>
              <p>{job.benefits}</p>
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
            [Users, "Expérience", job.experienceLevel],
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
          {job.salaryMin !== undefined && (
            <p className="text-sm mb-5">
              Salaire : {job.salaryMin.toLocaleString("fr-FR")}
              {job.salaryMax !== undefined
                ? ` – ${job.salaryMax.toLocaleString("fr-FR")}`
                : ""}{" "}
              {job.currency}
            </p>
          )}
          {canApply(job) ? (
            <Button className="w-full h-12" asChild>
              <a
                href={safeExternalUrl(job.applicationUrl)}
                target="_blank"
                rel="noopener noreferrer"
              >
                POSTULER MAINTENANT
                <ArrowUpRight />
              </a>
            </Button>
          ) : (
            <Button className="w-full h-12" disabled>
              {expired ? "OFFRE EXPIRÉE" : "CANDIDATURE NON DISPONIBLE"}
            </Button>
          )}
          <p className="text-[11px] text-muted-foreground mt-3 leading-relaxed">
            {expired
              ? "La date limite de cette annonce est dépassée."
              : "Les candidatures s’effectuent sur le site externe fourni dans l’annonce."}
          </p>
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
        </aside>
      </div>
      {similar.length > 0 && (
        <section className="section bg-muted">
          <div className="page-width">
            <div className="section-heading">
              <h2>D’autres opportunités pour toi</h2>
            </div>
            <div className="job-grid">
              {similar.map((j) => (
                <JobCard job={j} key={j.id} />
              ))}
            </div>
          </div>
        </section>
      )}
    </PublicLayout>
  );
}

export default JobDetail;
