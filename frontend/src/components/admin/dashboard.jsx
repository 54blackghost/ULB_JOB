import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { Button } from "../../components/ui/button";
import { useData, effectiveStatus } from "../../features/jobs/store";
import { AdminLayout } from "../../components/admin/admin-layout";
import { AddButton } from "../../components/admin/add-button";
import { JobTable } from "../../components/admin/job-table";

export const Dashboard = () => {
  const { data, error } = useData();
  const counts = (status) =>
    data.jobs.filter((j) => effectiveStatus(j) === status).length;
  return (
    <AdminLayout title="Vue d’ensemble" action={<AddButton />}>
      {error && <p className="text-destructive mb-5">{error}</p>}
      <div className="stat-grid">
        {[
          ["Total des offres", data.jobs.length],
          ["Offres publiées", counts("published")],
          ["Brouillons", counts("draft")],
          ["Offres archivées", counts("archived")],
          ["Offres expirées", counts("expired")],
        ].map(([label, count]) => (
          <div className="stat-card" key={label}>
            <p>{label}</p>
            <strong>{count}</strong>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        <section>
          <h2 className="font-extrabold mb-5">Répartition par catégorie</h2>
          <div className="space-y-4">
            {data.categories.map((c) => {
              const count = data.jobs.filter((j) => j.category === c.name).length;
              return (
                <div key={c.id}>
                  <div className="flex justify-between text-xs mb-2">
                    <span>{c.name}</span>
                    <span>{count}</span>
                  </div>
                  <progress
                    className="w-full h-2"
                    value={count}
                    max={Math.max(1, data.jobs.length)}
                    aria-label={c.name}
                  />
                </div>
              );
            })}
          </div>
        </section>
        <section>
          <h2 className="font-extrabold mb-5">L’activité de la démonstration</h2>
          <div className="border-y border-border py-5 space-y-5">
            <p className="flex justify-between text-sm">
              <span>Offres à la une</span>
              <strong>
                {data.jobs.filter((j) => j.isFeatured && effectiveStatus(j) === "published").length}
              </strong>
            </p>
            <p className="flex justify-between text-sm">
              <span>Entreprises et organismes fictifs</span>
              <strong>{data.companies.length}</strong>
            </p>
            <p className="flex justify-between text-sm">
              <span>Inscriptions newsletter simulées</span>
              <strong>{data.subscribers.length}</strong>
            </p>
          </div>
        </section>
      </div>
      <div className="flex items-center justify-between mb-5">
        <h2 className="font-extrabold">Dernières offres ajoutées</h2>
        <Button variant="link" asChild>
          <Link to="/admin/jobs">
            Tout voir
            <ArrowUpRight />
          </Link>
        </Button>
      </div>
      <JobTable jobs={data.jobs.slice(0, 5)} />
    </AdminLayout>
  );
}
export default Dashboard;