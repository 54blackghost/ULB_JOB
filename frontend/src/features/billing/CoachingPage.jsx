import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft } from "lucide-react";
import { toast } from "sonner";
import { QueryState, Workspace } from "../../components/layout/Workspace";
import { Button } from "../../components/ui/button";
import { useAuth } from "../../context/AuthContext";
import { useBilling } from "../../services/billing";
import {
  cancelCoaching,
  coachingStatuses,
  fetchMyCoaching,
  hoursText,
  requestCoaching,
} from "../../services/coaching";
import { errorMessage } from "../../services/errors";
import { displayDate } from "../jobs/store";
import { EntityForm } from "../profile/EntityForm";

const fields = (left) => [
  {
    name: "topic",
    label: "Ton besoin",
    type: "textarea",
    required: true,
    minLength: 10,
    maxLength: 2000,
    placeholder: "Ex. : préparer un entretien, revoir ma lettre de motivation…",
  },
  { name: "contact", label: "Téléphone ou WhatsApp", required: true, minLength: 5, maxLength: 160 },
  {
    name: "hours",
    label: "Durée souhaitée (heures)",
    type: "number",
    required: true,
    min: 0.5,
    max: left,
    step: 0.5,
    initial: Math.min(1, left),
  },
];

const RequestForm = ({ billing, refresh }) => {
  if (billing.plan !== "pro")
    return (
      <div className="empty-state">
        <p className="mb-5">L’accompagnement de 10 heures par mois est inclus dans la formule Pro.</p>
        <Button asChild>
          <Link to="/pricing">Passer au Pro</Link>
        </Button>
      </div>
    );
  const left = billing.coaching_total - billing.coaching_used;
  return (
    <section>
      <p className="mb-6 rounded-lg bg-muted p-5 text-sm">
        <strong className="block text-lg">
          {hoursText(left)} sur {hoursText(billing.coaching_total)} disponibles
        </strong>
        Les heures non utilisées ne sont pas reportées après le{" "}
        {displayDate(billing.coaching_renews_at)}.
      </p>
      {left > 0 && (
        <EntityForm
          // Vide le formulaire après l'envoi.
          key={billing.coaching_used}
          id="coaching"
          fields={fields(left)}
          actions={[{ value: "send", label: "Envoyer ma demande" }]}
          onSubmit={async (values) => {
            await requestCoaching(values);
            toast.success("Demande envoyée. L’équipe te contactera.");
            await refresh();
          }}
        />
      )}
    </section>
  );
};

const Request = ({ item, refresh }) => {
  async function cancel() {
    try {
      await cancelCoaching(item.id);
      toast.success("Demande annulée, les heures sont rendues.");
    } catch (e) {
      toast.error(errorMessage(e));
    }
    await refresh();
  }
  return (
    <li className="rounded-lg border border-border p-5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">
          {displayDate(item.created_at)} · {hoursText(item.hours)}
        </span>
        <span className={`tag ${item.status === "scheduled" ? "tag-new" : ""}`}>
          {coachingStatuses[item.status]}
        </span>
      </div>
      <p className="mt-3 break-words whitespace-pre-line">{item.topic}</p>
      {item.reply && (
        <p className="mt-3 border-l-4 border-primary pl-3 break-words whitespace-pre-line">
          <strong>Réponse de l’équipe :</strong> {item.reply}
        </p>
      )}
      {item.status === "open" && (
        <Button variant="ghost" size="sm" className="mt-3" onClick={() => void cancel()}>
          Annuler la demande
        </Button>
      )}
    </li>
  );
};

export const CoachingPage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const billing = useBilling();
  const requests = useQuery({
    queryKey: ["coaching", user.id],
    queryFn: () => fetchMyCoaching(user.id),
  });
  const refresh = () =>
    Promise.all(
      ["coaching", "billing"].map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
    );
  return (
    <Workspace title="Accompagnement" text="Avance dans ta recherche avec l’aide de notre équipe.">
      <Link to="/account" className="section-link mb-7">
        <ChevronLeft />
        Mon compte
      </Link>
      <QueryState query={billing}>
        {(data) => <RequestForm billing={data} refresh={refresh} />}
      </QueryState>
      <h2 className="mt-10 mb-4 font-extrabold">Mes demandes</h2>
      <QueryState query={requests}>
        {(list) =>
          list.length ? (
            <ul className="grid gap-4">
              {list.map((item) => (
                <Request key={item.id} item={item} refresh={refresh} />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Aucune demande pour le moment.</p>
          )
        }
      </QueryState>
    </Workspace>
  );
};
export default CoachingPage;
