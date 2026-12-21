import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Building2, ChevronLeft, Pencil, Plus, Users } from "lucide-react";
import { toast } from "sonner";
import { Pager } from "../../components/admin/pager";
import { QueryState, Workspace } from "../../components/layout/Workspace";
import { Button } from "../../components/ui/button";
import { useAuth } from "../../context/AuthContext";
import {
  canEditCompany,
  changeLogo,
  memberLabels,
  saveCompany,
  useMyCompanies,
} from "../../services/companies";
import { listManagedJobs } from "../../services/jobs";
import { JobEditor } from "../jobs/JobEditor";
import { JobTable } from "../jobs/JobTable";
import { statusLabels } from "../jobs/store";
import { EntityForm } from "../profile/EntityForm";
import { FilePicker } from "../profile/files";
import { companyFields } from "./companyFields";
import { CompanyLogo } from "./CompanyLogo";
import { RecruitingStats } from "./RecruitingStats";

const EYEBROW = "ESPACE RECRUTEUR";
const PAGE_SIZE = 20;

const Back = () => (
  <Link to="/recruiter" className="section-link mb-7">
    <ChevronLeft />
    Espace recruteur
  </Link>
);

const NoCompany = () => (
  <div className="empty-state">
    <Building2 className="mx-auto mb-4" size={32} aria-hidden />
    <h2 className="mb-2 text-lg font-bold text-foreground">Commence par ton entreprise</h2>
    <p className="mb-5 text-sm">Crée sa page pour pouvoir publier des offres.</p>
    <Button asChild>
      <Link to="/recruiter/companies/new">Créer mon entreprise</Link>
    </Button>
  </div>
);

const ManagedJobs = ({ companies }) => {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const companyIds = companies.map((c) => c.id);
  const query = useQuery({
    queryKey: ["jobs", "managed", companyIds, status, page],
    queryFn: () => listManagedJobs({ companyIds, status }, page, PAGE_SIZE),
    placeholderData: keepPreviousData,
  });
  // Mêmes règles que can_manage_job dans la base.
  const canManage = (job) =>
    job.createdBy === user.id ||
    companies.some((c) => c.id === job.companyId && canEditCompany(c));
  return (
    <section className="mt-12">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-extrabold">Mes offres</h2>
        <select
          className="field w-auto!"
          aria-label="Filtrer par statut"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tous les statuts</option>
          {Object.entries(statusLabels).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <QueryState query={query}>
        {({ jobs, count }) => (
          <>
            <JobTable jobs={jobs} basePath="/recruiter/jobs" canManage={canManage} />
            <Pager page={page} setPage={setPage} hasMore={page * PAGE_SIZE < count} />
          </>
        )}
      </QueryState>
    </section>
  );
};

export const RecruiterHome = () => {
  const { user } = useAuth();
  const companies = useMyCompanies(user.id);
  return (
    <Workspace
      eyebrow={EYEBROW}
      title="Mes recrutements"
      text="Gère tes entreprises, tes offres et tes candidatures."
      action={
        companies.data?.length > 0 && (
          <Button asChild>
            <Link to="/recruiter/jobs/new">
              <Plus />
              Publier une offre
            </Link>
          </Button>
        )
      }
    >
      <QueryState query={companies}>
        {(list) =>
          list.length === 0 ? (
            <NoCompany />
          ) : (
            <>
              <RecruitingStats companies={list} />
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-extrabold">Mes entreprises</h2>
                <Button asChild variant="outline">
                  <Link to="/recruiter/companies/new">
                    <Plus />
                    Ajouter
                  </Link>
                </Button>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2">
                {list.map((c) => (
                  <li key={c.id} className="flex items-center gap-4 rounded-lg border border-border p-4">
                    <CompanyLogo company={c} />
                    <div className="min-w-0 flex-1 break-words">
                      <Link to={`/companies/${c.slug}`} className="font-bold hover:underline">
                        {c.name}
                      </Link>
                      {c.is_verified && (
                        <BadgeCheck className="ml-1 inline text-secondary" size={16} aria-label="Vérifiée" />
                      )}
                      <p className="mt-1 text-xs text-muted-foreground">
                        {c.is_suspended ? "Suspendue par l’administration" : memberLabels[c.memberRole]}
                      </p>
                    </div>
                    <Button asChild variant="ghost" size="icon" title="Équipe">
                      <Link to={`/recruiter/companies/${c.id}/team`} aria-label={`Équipe de ${c.name}`}>
                        <Users />
                      </Link>
                    </Button>
                    {canEditCompany(c) && (
                      <Button asChild variant="ghost" size="icon">
                        <Link to={`/recruiter/companies/${c.id}`} aria-label={`Modifier ${c.name}`}>
                          <Pencil />
                        </Link>
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
              <ManagedJobs companies={list} />
            </>
          )
        }
      </QueryState>
    </Workspace>
  );
};

export const CompanyEditor = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const companies = useMyCompanies(user.id);
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["companies"] }),
      queryClient.invalidateQueries({ queryKey: ["public"] }),
    ]);

  const form = (company) => (
    <EntityForm
      id="company"
      fields={companyFields}
      initial={company}
      onCancel={() => navigate("/recruiter")}
      onSubmit={async (values) => {
        const saved = await saveCompany(values, company);
        await refresh();
        toast.success("Entreprise enregistrée.");
        // Après la création, on reste sur la fiche pour ajouter le logo.
        navigate(company ? "/recruiter" : `/recruiter/companies/${saved.id}`);
      }}
    />
  );

  return (
    <Workspace
      eyebrow={EYEBROW}
      title={id ? "Modifier l’entreprise" : "Créer une entreprise"}
      text="Ces informations sont publiques."
    >
      <Back />
      {!id ? (
        form()
      ) : (
        <QueryState query={companies}>
          {(list) => {
            const company = list.find((c) => c.id === id && canEditCompany(c));
            if (!company) return <p className="empty-state">Entreprise introuvable.</p>;
            return (
              <>
                <div className="mb-9 flex flex-wrap items-center gap-5">
                  <CompanyLogo company={company} className="size-20!" />
                  <FilePicker
                    bucket="company-logos"
                    label="Logo"
                    current={company.logo_url}
                    onChange={async (file) => {
                      await changeLogo(company, file);
                      await refresh();
                    }}
                  />
                </div>
                {form(company)}
              </>
            );
          }}
        </QueryState>
      )}
    </Workspace>
  );
};

export const RecruiterJobForm = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const companies = useMyCompanies(user.id);
  return (
    <Workspace eyebrow={EYEBROW} title={id ? "Modifier l’offre" : "Publier une offre"}>
      <Back />
      <QueryState query={companies}>
        {(list) =>
          list.length ? <JobEditor companies={list} backTo="/recruiter" /> : <NoCompany />
        }
      </QueryState>
    </Workspace>
  );
};
