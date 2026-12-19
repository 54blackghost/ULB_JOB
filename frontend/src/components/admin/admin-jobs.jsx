import { useState } from "react";
import { useParams } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { listCompanies } from "../../services/companies";
import { listManagedJobs } from "../../services/jobs";
import { JobEditor } from "../../features/jobs/JobEditor";
import { JobTable } from "../../features/jobs/JobTable";
import { statusLabels } from "../../features/jobs/store";
import { QueryState } from "../layout/Workspace";
import { Button } from "../ui/button";
import { AddButton } from "./add-button";
import { AdminLayout } from "./admin-layout";
import { Pager } from "./pager";

const PAGE_SIZE = 20;

export const AdminJobs = () => {
  const [draft, setDraft] = useState("");
  const [filters, setFilters] = useState({ search: "", status: "" });
  const [page, setPage] = useState(1);
  const change = (patch) => {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(1);
  };
  const query = useQuery({
    queryKey: ["jobs", "admin", filters, page],
    queryFn: () => listManagedJobs(filters, page, PAGE_SIZE),
    placeholderData: keepPreviousData,
  });
  return (
    <AdminLayout title="Gestion des offres" action={<AddButton />}>
      <form
        className="mb-6 flex flex-wrap items-center gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          change({ search: draft });
        }}
      >
        <input
          className="field max-w-sm"
          type="search"
          aria-label="Rechercher un titre d’offre"
          placeholder="Rechercher un titre…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <Button type="submit" variant="outline" className="h-11">
          Rechercher
        </Button>
        <select
          className="field w-auto!"
          aria-label="Filtrer par statut"
          value={filters.status}
          onChange={(e) => change({ status: e.target.value })}
        >
          <option value="">Tous les statuts</option>
          {Object.entries(statusLabels).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </form>
      <QueryState query={query}>
        {({ jobs, count }) => (
          <>
            <p className="mb-3 text-xs text-muted-foreground">{count} offre(s)</p>
            <JobTable admin jobs={jobs} basePath="/admin/jobs" />
            <Pager page={page} setPage={setPage} hasMore={page * PAGE_SIZE < count} />
          </>
        )}
      </QueryState>
    </AdminLayout>
  );
};

export const AdminJobForm = () => {
  const { id } = useParams();
  const companies = useQuery({
    queryKey: ["companies", "all"],
    queryFn: () => listCompanies("", 0, 999),
  });
  return (
    <AdminLayout title={id ? "Modifier l’offre" : "Ajouter une offre"}>
      <QueryState query={companies}>
        {({ rows }) =>
          rows.length ? (
            <JobEditor admin companies={rows} backTo="/admin/jobs" />
          ) : (
            <p className="empty-state">
              Ajoute d’abord une entreprise dans « Entreprises et organismes ».
            </p>
          )
        }
      </QueryState>
    </AdminLayout>
  );
};
