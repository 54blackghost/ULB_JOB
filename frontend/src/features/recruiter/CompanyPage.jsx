import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, Globe, Mail, MapPin, Phone, Users } from "lucide-react";
import { JobCard } from "../../components/jobs/JobCard";
import { Pager } from "../../components/admin/pager";
import { PublicLayout } from "../../components/layout/PublicLayout";
import { QueryState } from "../../components/layout/Workspace";
import { Button } from "../../components/ui/button";
import { fetchCompany } from "../../services/companies";
import { usePublicJobs } from "../../services/jobs";
import { ReportButton } from "../reports/ReportButton";
import { CompanyLogo } from "./CompanyLogo";

const Info = ({ icon: Icon, children }) =>
  children ? (
    <span className="flex min-w-0 items-center gap-2 break-all">
      <Icon className="shrink-0" size={16} aria-hidden />
      {children}
    </span>
  ) : null;

const Text = ({ title, children }) =>
  children ? (
    <section className="border-t border-border py-7">
      <h2 className="mb-4 text-lg font-extrabold">{title}</h2>
      <p className="text-sm leading-relaxed break-words whitespace-pre-line">{children}</p>
    </section>
  ) : null;

const CompanyJobs = ({ companyId }) => {
  const [page, setPage] = useState(1);
  const query = usePublicJobs({ companyId }, page, 6);
  return (
    <section className="border-t border-border py-7">
      <h2 className="mb-5 text-lg font-extrabold">Offres publiées</h2>
      <QueryState query={query}>
        {({ jobs, count }) =>
          jobs.length ? (
            <>
              <div className="job-grid">
                {jobs.map((job) => (
                  <JobCard key={job.id} job={job} />
                ))}
              </div>
              <Pager page={page} setPage={setPage} hasMore={page * 6 < count} />
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Aucune offre ouverte pour le moment.</p>
          )
        }
      </QueryState>
    </section>
  );
};

export const CompanyPage = () => {
  const { slug } = useParams();
  const query = useQuery({
    queryKey: ["public", "company", slug],
    queryFn: () => fetchCompany("slug", slug),
  });
  return (
    <PublicLayout>
      <QueryState query={query}>
        {(company) =>
          company ? (
            <>
              <section className="page-title">
                <div className="page-width flex flex-wrap items-center gap-6">
                  <CompanyLogo company={company} className="size-20!" />
                  <div className="min-w-0 flex-1 basis-60 break-words">
                    <h1>{company.name}</h1>
                    <p>{company.sector}</p>
                    {company.is_verified && (
                      <p className="mt-2 flex items-center gap-1 text-xs font-semibold">
                        <BadgeCheck size={16} aria-hidden />
                        Entreprise vérifiée par ULB JOB
                      </p>
                    )}
                  </div>
                </div>
              </section>
              <div className="page-width section">
                <div className="flex flex-wrap gap-x-6 gap-y-3 pb-7 text-sm">
                  <Info icon={MapPin}>
                    {[company.address, company.city, company.country].filter(Boolean).join(", ")}
                  </Info>
                  <Info icon={Users}>{company.size && `${company.size} salariés`}</Info>
                  <Info icon={Globe}>
                    {company.website_url && (
                      <a className="underline" href={company.website_url} target="_blank" rel="noopener noreferrer">
                        Site internet
                      </a>
                    )}
                  </Info>
                  <Info icon={Mail}>
                    {company.contact_email && (
                      <a className="underline" href={`mailto:${company.contact_email}`}>
                        {company.contact_email}
                      </a>
                    )}
                  </Info>
                  <Info icon={Phone}>{company.contact_phone}</Info>
                </div>
                <Text title="À propos">{company.description}</Text>
                <Text title="Activités">{company.activities}</Text>
                <CompanyJobs companyId={company.id} />
                <ReportButton type="company" id={company.id} />
              </div>
            </>
          ) : (
            <div className="empty-state">
              <h1 className="text-2xl font-bold">Cette entreprise n’est pas disponible.</h1>
              <Button asChild className="mt-5">
                <Link to="/jobs">Voir les offres</Link>
              </Button>
            </div>
          )
        }
      </QueryState>
    </PublicLayout>
  );
};
export default CompanyPage;
