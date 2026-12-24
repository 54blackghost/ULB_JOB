import { useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { displayDate } from "../../features/jobs/store";
import { EntityForm } from "../../features/profile/EntityForm";
import { listPayments, paymentLabels, price } from "../../services/billing";
import { coachingStatuses, hoursText, listCoaching, updateCoaching } from "../../services/coaching";
import { PagedList } from "./admin-inbox";

const StatusFilter = ({ label, value, options, onChange }) => (
  <select
    className="field mb-6 w-auto!"
    aria-label={label}
    value={value}
    onChange={(e) => onChange(e.target.value)}
  >
    {Object.entries(options).map(([key, text]) => (
      <option key={key} value={key}>
        {text}
      </option>
    ))}
  </select>
);

export const AdminPayments = () => {
  const [status, setStatus] = useState("");
  return (
    <PagedList
      key={status}
      title="Paiements"
      name={["payments", "admin", status]}
      fetchPage={(from, to) => listPayments(status, from, to)}
      empty="Aucun paiement dans cette liste."
      toolbar={
        <StatusFilter
          label="Filtrer les paiements"
          value={status}
          options={{ "": "Tous les paiements", ...paymentLabels }}
          onChange={setStatus}
        />
      }
    >
      {(rows) => (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Membre</th>
                <th>Achat</th>
                <th>Montant</th>
                <th>Statut</th>
                <th>Date</th>
                <th>Référence du prestataire</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>{p.customer_email}</td>
                  <td>{p.item.label}</td>
                  <td className="whitespace-nowrap">{price(p.amount, p.currency)}</td>
                  <td>
                    <span className={`tag ${p.status === "paid" ? "tag-new" : ""}`}>
                      {paymentLabels[p.status]}
                    </span>
                  </td>
                  <td className="whitespace-nowrap">{displayDate(p.created_at)}</td>
                  <td>{p.provider_reference ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PagedList>
  );
};

const coachingFields = [
  { name: "status", label: "Statut", options: coachingStatuses },
  { name: "hours", label: "Heures décomptées", type: "number", required: true, min: 0.5, max: 10, step: 0.5 },
  {
    name: "reply",
    label: "Réponse au membre (date, lieu, lien…)",
    type: "textarea",
    rows: 3,
    maxLength: 2000,
  },
];

const nameOf = (member) =>
  member?.professional_name ||
  [member?.first_name, member?.last_name].filter(Boolean).join(" ") ||
  "Membre";

export const AdminCoaching = () => {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("open");
  return (
    <PagedList
      key={status}
      title="Accompagnement"
      name={["coaching", "admin", status]}
      fetchPage={(from, to) => listCoaching(status, from, to)}
      empty="Aucune demande dans cette liste."
      toolbar={
        <StatusFilter
          label="Filtrer les demandes"
          value={status}
          options={coachingStatuses}
          onChange={setStatus}
        />
      }
    >
      {(rows) => (
        <ul className="grid gap-4">
          {rows.map((r) => (
            <li key={r.id} className="rounded-lg border border-border bg-background p-5">
              <h2 className="font-bold break-words">
                <Link className="underline" to={`/profiles/${r.user_id}`}>
                  {nameOf(r.member)}
                </Link>
              </h2>
              <p className="mt-1 text-xs break-words text-muted-foreground">
                {r.contact} · {hoursText(r.hours)} · {displayDate(r.created_at)}
              </p>
              <p className="my-4 text-sm leading-relaxed break-words whitespace-pre-line">{r.topic}</p>
              <EntityForm
                id={`coaching-${r.id}`}
                fields={coachingFields}
                initial={r}
                onSubmit={async (values) => {
                  await updateCoaching(r.id, values);
                  await queryClient.invalidateQueries({ queryKey: ["coaching"] });
                  toast.success("Demande mise à jour. Le membre est prévenu.");
                }}
              />
            </li>
          ))}
        </ul>
      )}
    </PagedList>
  );
};
