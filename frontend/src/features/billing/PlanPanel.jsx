import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { FileText, LifeBuoy, Sparkles } from "lucide-react";
import { QueryState } from "../../components/layout/Workspace";
import { Button } from "../../components/ui/button";
import {
  fetchMyPayments,
  paymentLabels,
  planLabels,
  price,
  useBilling,
} from "../../services/billing";
import { displayDate } from "../jobs/store";

const texts = {
  free: "Tu vois les offres de base. Les alertes et les offres Premium demandent un abonnement.",
  starter: "Tu vois les offres Premium de ton domaine et tu reçois ses nouvelles offres en direct.",
  pro: "Tu as accès à toutes les offres Premium, à la création de CV et à l’accompagnement.",
};

const Payments = ({ userId }) => {
  const query = useQuery({
    queryKey: ["payments", "mine", userId],
    queryFn: () => fetchMyPayments(userId),
  });
  if (!query.data?.length) return null;
  return (
    <details className="mt-6 text-sm">
      <summary className="cursor-pointer font-semibold">Mes derniers paiements</summary>
      <ul className="mt-3 grid gap-2">
        {query.data.map((p) => (
          <li
            key={p.id}
            className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2"
          >
            <span>
              {p.item.label} · {price(p.amount, p.currency)}
              <span className="block text-xs text-muted-foreground">{displayDate(p.created_at)}</span>
            </span>
            <span className="flex items-center gap-3">
              {p.status !== "paid" && (
                <Link className="underline" to={`/payment?id=${p.id}`}>
                  Vérifier
                </Link>
              )}
              <span className={`tag ${p.status === "paid" ? "tag-new" : ""}`}>
                {paymentLabels[p.status]}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
};

/** Formule en cours et accès aux services payants, dans « Mon compte ». */
export const PlanPanel = ({ userId }) => {
  const billing = useBilling();
  return (
    <section className="border-t border-border pt-8">
      <h2 className="mb-4 font-extrabold">Ma formule</h2>
      <QueryState query={billing}>
        {({ plan, ends_at, sector }) => (
          <div className="rounded-lg bg-muted p-5">
            <p className="text-lg font-extrabold">{planLabels[plan]}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {texts[plan]}
              {ends_at && ` Valable jusqu’au ${displayDate(ends_at)}.`}
            </p>
            {plan === "starter" && sector && (
              <p className="mt-2 text-sm">
                Domaine de ton abonnement : <strong>{sector}</strong>. Pour en changer, modifie ton
                profil avant le prochain renouvellement.
              </p>
            )}
            {plan !== "free" && (
              <p className="mt-2 text-sm">
                Tes alertes suivent ton domaine d’activité et tes compétences.{" "}
                <Link className="underline" to="/account/profile">
                  Vérifier mon profil
                </Link>
              </p>
            )}
            <div className="mt-5 flex flex-wrap gap-3">
              <Button asChild>
                <Link to="/pricing">
                  <Sparkles />
                  {plan === "pro" ? "Prolonger" : "Changer de formule"}
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/account/cv">
                  <FileText />
                  Mes CV
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/account/coaching">
                  <LifeBuoy />
                  Accompagnement
                </Link>
              </Button>
            </div>
          </div>
        )}
      </QueryState>
      <Payments userId={userId} />
    </section>
  );
};
