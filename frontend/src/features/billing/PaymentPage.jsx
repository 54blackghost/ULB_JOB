import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleCheck, CircleX, Clock3 } from "lucide-react";
import { QueryState, Workspace } from "../../components/layout/Workspace";
import { Button } from "../../components/ui/button";
import { checkPayment, fetchPayment, price } from "../../services/billing";
import { PayButton } from "./PayButton";

const CHECK_EVERY = 4000;
const MAX_CHECKS = 30; // environ deux minutes

const Status = ({ icon: Icon, className, title, text, children }) => (
  <div role="status" className="mx-auto max-w-lg text-center">
    <Icon className={`mx-auto size-12 ${className}`} aria-hidden />
    <h2 className="mt-5 text-xl font-extrabold">{title}</h2>
    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{text}</p>
    <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>
  </div>
);

const Result = ({ payment }) => {
  const queryClient = useQueryClient();
  const alreadyPaid = payment.status === "paid";
  // Le serveur interroge le prestataire : l'adresse de retour ne prouve rien à elle seule.
  const query = useQuery({
    queryKey: ["payment-status", payment.id],
    queryFn: () => checkPayment(payment.id),
    enabled: !alreadyPaid,
    refetchInterval: ({ state }) =>
      state.data === "pending" && state.dataUpdateCount < MAX_CHECKS ? CHECK_EVERY : false,
  });
  const status = alreadyPaid ? "paid" : query.data;
  useEffect(() => {
    if (status !== "paid") return;
    for (const key of ["billing", "jobs", "payments"])
      void queryClient.invalidateQueries({ queryKey: [key] });
  }, [status, queryClient]);

  if (status === "paid")
    return (
      <Status
        icon={CircleCheck}
        className="text-success"
        title="Paiement confirmé"
        text={`${payment.item.label} · ${price(payment.amount, payment.currency)}`}
      >
        <Button asChild>
          {payment.product === "cv" ? (
            <Link to="/account/cv">Créer mon CV</Link>
          ) : (
            <Link to="/jobs">Voir les offres</Link>
          )}
        </Button>
        <Button asChild variant="outline">
          <Link to="/account">Mon compte</Link>
        </Button>
      </Status>
    );
  if (query.isError)
    return (
      <Status
        icon={Clock3}
        className="text-muted-foreground"
        title="Vérification impossible pour le moment"
        text="Si tu as déjà payé, ne paie pas une seconde fois : vérifie à nouveau dans quelques minutes, ou contacte-nous."
      >
        <Button disabled={query.isFetching} onClick={() => void query.refetch()}>
          Vérifier à nouveau
        </Button>
        <Button asChild variant="outline">
          <Link to="/contact">Nous contacter</Link>
        </Button>
      </Status>
    );
  if (status === "failed")
    return (
      <Status
        icon={CircleX}
        className="text-destructive"
        title="Le paiement n’a pas abouti"
        text="Il a été refusé, annulé, ou la page a expiré. Tu peux recommencer."
      >
        <PayButton product={payment.product}>Recommencer</PayButton>
        <Button asChild variant="outline">
          <Link to="/pricing">Voir les tarifs</Link>
        </Button>
      </Status>
    );
  return (
    <Status
      icon={Clock3}
      className="text-muted-foreground"
      title="Paiement en cours de vérification"
      text="Valide la demande sur ton téléphone si ce n’est pas encore fait. Cette page se met à jour toute seule."
    >
      <Button variant="outline" disabled={query.isFetching} onClick={() => void query.refetch()}>
        Vérifier maintenant
      </Button>
      {query.isSuccess && <PayButton product={payment.product}>Reprendre le paiement</PayButton>}
    </Status>
  );
};

/** Suivi d'un achat, ouvert au retour du prestataire ou depuis « Mon compte ». */
export const PaymentPage = () => {
  const [params] = useSearchParams();
  // Certains prestataires collent leurs propres paramètres à la fin de l’adresse.
  const id = (params.get("id") ?? "").slice(0, 36);
  const valid = /^[0-9a-f-]{36}$/i.test(id);
  const query = useQuery({
    queryKey: ["payments", id],
    queryFn: () => fetchPayment(id),
    enabled: valid,
  });
  const missing = (
    <div className="empty-state">
      <p className="mb-5">Paiement introuvable.</p>
      <Button asChild>
        <Link to="/account">Mon compte</Link>
      </Button>
    </div>
  );
  return (
    <Workspace title="Suivi du paiement">
      {valid ? (
        <QueryState query={query}>
          {(payment) => (payment ? <Result key={payment.id} payment={payment} /> : missing)}
        </QueryState>
      ) : (
        missing
      )}
    </Workspace>
  );
};
export default PaymentPage;
