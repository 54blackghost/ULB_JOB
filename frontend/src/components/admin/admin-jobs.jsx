import { useState } from "react";
import {} from "lucide-react";
import { useData, effectiveStatus, statusLabels } from "../../features/jobs/store";
import { AdminLayout } from "../../components/admin/admin-layout";
import { AddButton } from "../../components/admin/add-button";
import { JobTable } from "../../components/admin/job-table";

export const AdminJobs = () => {
  const { data } = useData();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [cat, setCat] = useState("");
  const jobs = data.jobs.filter(
    (j) =>
      (!q || `${j.title} ${j.companyName} ${j.city}`.toLowerCase().includes(q.toLowerCase())) &&
      (!status || effectiveStatus(j) === status) &&
      (!cat || j.category === cat),
  );
  return (
    <AdminLayout title="Gestion des offres" action={<AddButton />}>
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <input
          className="field max-w-sm"
          aria-label="Rechercher dans les offres administrateur"
          placeholder="Rechercher un titre, une entreprise…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select
          className="field w-auto"
          aria-label="Filtrer par statut"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">Tous les statuts</option>
          {Object.entries(statusLabels).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select
          className="field w-auto"
          aria-label="Filtrer par catégorie"
          value={cat}
          onChange={(e) => setCat(e.target.value)}
        >
          <option value="">Toutes les catégories</option>
          {data.categories.map((c) => (
            <option key={c.id}>{c.name}</option>
          ))}
        </select>
        <span className="text-xs text-muted-foreground">{jobs.length} offre(s)</span>
      </div>
      <JobTable jobs={jobs} />
    </AdminLayout>
  );
}

export default AdminJobs;
