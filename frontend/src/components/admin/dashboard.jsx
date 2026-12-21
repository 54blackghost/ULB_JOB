import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight } from "lucide-react";
import { fetchAdminStats } from "../../services/accounts";
import { listManagedJobs } from "../../services/jobs";
import { JobTable } from "../../features/jobs/JobTable";
import { QueryState } from "../layout/Workspace";
import { Button } from "../ui/button";
import { AddButton } from "./add-button";
import { AdminLayout } from "./admin-layout";

const labels = {
  users: "Comptes",
  candidates: "Candidats",
  recruiters: "Recruteurs et entreprises",
  companies: "Entreprises",
  jobs: "Offres",
  jobs_published: "Offres publiées",
  applications: "Candidatures",
  reports_open: "Signalements à traiter",
  subscribers: "Inscrits à la newsletter",
};

const links = {
  users: "/admin/users",
  companies: "/admin/companies",
  jobs: "/admin/jobs",
  reports_open: "/admin/reports",
  subscribers: "/admin/newsletter",
};

export const Dashboard = () => {
  const stats = useQuery({ queryKey: ["stats"], queryFn: fetchAdminStats });
  const latest = useQuery({
    queryKey: ["jobs", "latest"],
    queryFn: () => listManagedJobs({}, 1, 5),
  });
  return (
    <AdminLayout title="Vue d’ensemble" action={<AddButton />}>
      <QueryState query={stats}>
        {(data) => (
          <div className="mb-10 grid grid-cols-2 gap-3 lg:grid-cols-3">
            {Object.entries(labels).map(([key, label]) => (
              <div className="stat-card" key={key}>
                <p>
                  {links[key] ? (
                    <Link className="underline" to={links[key]}>
                      {label}
                    </Link>
                  ) : (
                    label
                  )}
                </p>
                <strong>{data[key]}</strong>
              </div>
            ))}
          </div>
        )}
      </QueryState>
      <div className="mb-5 flex items-center justify-between">
        <h2 className="font-extrabold">Dernières offres ajoutées</h2>
        <Button variant="link" asChild>
          <Link to="/admin/jobs">
            Tout voir
            <ArrowUpRight />
          </Link>
        </Button>
      </div>
      <QueryState query={latest}>
        {({ jobs }) => <JobTable admin jobs={jobs} basePath="/admin/jobs" />}
      </QueryState>
    </AdminLayout>
  );
};
export default Dashboard;
