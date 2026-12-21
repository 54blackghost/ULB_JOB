import { useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { setUserSuspended } from "../../services/accounts";
import { saveCompany } from "../../services/companies";
import { errorMessage } from "../../services/errors";
import { saveJob } from "../../services/jobs";
import { listReports, reportStatuses, setReportStatus } from "../../services/reports";
import { Button } from "../ui/button";
import { PagedList } from "./admin-inbox";
import { ConfirmModal } from "./confirm-modal";

const types = {
  job: {
    label: "Offre",
    warning: "L’offre ne sera plus visible.",
    suspend: (id) => saveJob({ status: "suspended" }, id),
  },
  company: {
    label: "Entreprise",
    warning: "L’entreprise et toutes ses offres ne seront plus visibles.",
    suspend: (id) => saveCompany({ is_suspended: true }, { id }),
  },
  profile: {
    label: "Profil",
    warning: "La personne perdra l’accès aux fonctions de son compte.",
    suspend: (id) => setUserSuspended(id, true),
  },
};

const Report = ({ report: r, run, ask }) => {
  const type = types[r.target_type];
  const close = (status, message) => void run(() => setReportStatus(r.id, status), message);
  const askSuspension = () =>
    ask({
      title: `Suspendre « ${r.target.label} » ?`,
      text: `${type.warning} Le signalement sera marqué comme résolu.`,
      action: () =>
        void run(async () => {
          await type.suspend(r.target_id);
          await setReportStatus(r.id, "resolved");
        }, "Élément suspendu."),
    });
  return (
    <li className="rounded-lg border border-border bg-background p-5">
      <div className="flex flex-wrap gap-2">
        <span className="tag">{type.label}</span>
        {r.target?.suspended && <span className="tag">Déjà suspendu</span>}
      </div>
      <h2 className="mt-2 font-bold break-words">
        {r.target ? (
          <Link className="underline" to={r.target.link}>
            {r.target.label}
          </Link>
        ) : (
          "Élément supprimé"
        )}
      </h2>
      <p className="mt-2 text-sm font-semibold break-words">{r.reason}</p>
      {r.details && (
        <p className="mt-1 text-sm leading-relaxed break-words whitespace-pre-line">{r.details}</p>
      )}
      <p className="mt-2 text-xs text-muted-foreground">
        {new Date(r.created_at).toLocaleDateString("fr-FR", { dateStyle: "medium" })}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {r.status === "open" ? (
          <>
            {r.target && !r.target.suspended && (
              <Button size="sm" variant="destructive" onClick={askSuspension}>
                Suspendre
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={() => close("resolved", "Signalement résolu.")}>
              Marquer comme résolu
            </Button>
            <Button size="sm" variant="ghost" onClick={() => close("dismissed", "Signalement rejeté.")}>
              Rejeter
            </Button>
          </>
        ) : (
          <Button size="sm" variant="outline" onClick={() => close("open", "Signalement rouvert.")}>
            Rouvrir
          </Button>
        )}
      </div>
    </li>
  );
};

export const AdminReports = () => {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("open");
  const [confirm, setConfirm] = useState(null);

  async function run(action, message) {
    try {
      await action();
      toast.success(message);
    } catch (e) {
      toast.error(errorMessage(e));
    }
    // Aussi après une erreur : la suspension a pu réussir sans le reste.
    await Promise.all(
      ["reports", "stats", "jobs", "companies", "accounts", "public"].map((key) =>
        queryClient.invalidateQueries({ queryKey: [key] }),
      ),
    );
  }

  return (
    <>
      <PagedList
        key={status}
        title="Signalements"
        name={["reports", status]}
        fetchPage={(from, to) => listReports(status, from, to)}
        empty="Aucun signalement dans cette liste."
        toolbar={
          <select
            className="field mb-6 w-auto!"
            aria-label="Filtrer les signalements"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {Object.entries(reportStatuses).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        }
      >
        {(rows) => (
          <ul className="grid gap-4">
            {rows.map((r) => (
              <Report key={r.id} report={r} run={run} ask={setConfirm} />
            ))}
          </ul>
        )}
      </PagedList>
      <ConfirmModal confirmation={confirm} close={() => setConfirm(null)} />
    </>
  );
};
export default AdminReports;
