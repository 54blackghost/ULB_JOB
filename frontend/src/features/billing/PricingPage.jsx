import { Link } from "react-router-dom";
import { Check, FileText } from "lucide-react";
import { PublicLayout } from "../../components/layout/PublicLayout";
import { QueryState } from "../../components/layout/Workspace";
import { Button } from "../../components/ui/button";
import { useAuth } from "../../context/AuthContext";
import { planLabels, price, useBilling, useProducts } from "../../services/billing";
import { displayDate } from "../jobs/store";
import { PayButton } from "./PayButton";

const plans = [
  {
    id: "free",
    text: "Pour commencer ta recherche.",
    features: [
      "Toutes les offres de base",
      "Candidature et suivi sur ULB JOB",
      "Aperçu verrouillé des offres Premium",
    ],
  },
  {
    id: "starter",
    text: "Pour suivre ton domaine de près.",
    features: [
      "Tout ce qui est dans Free",
      "Les offres Premium de ton domaine uniquement",
      "Une alerte en direct à chaque nouvelle offre de ton domaine",
    ],
  },
  {
    id: "pro",
    text: "Pour viser les meilleures offres.",
    features: [
      "Tout ce qui est dans Free et Starter",
      "Les offres Premium, dans tous les domaines",
      "Une alerte en direct à chaque offre Premium",
      "Création de CV incluse",
      "10 heures d’accompagnement par mois",
    ],
  },
];

const PlanAction = ({ id, current }) => {
  const { user } = useAuth();
  if (id === "free")
    return (
      <Button asChild variant="outline" className="h-11 w-full">
        {user ? <Link to="/jobs">Voir les offres</Link> : <Link to="/signin">Créer mon compte</Link>}
      </Button>
    );
  return (
    <PayButton product={id} variant={id === "pro" ? "default" : "outline"} className="h-11 w-full">
      {current === id ? "Ajouter un mois" : `Choisir ${planLabels[id]}`}
    </PayButton>
  );
};

const Plan = ({ plan, product, billing }) => {
  const isCurrent = billing?.plan === plan.id;
  return (
    <article
      className={`flex flex-col rounded-lg border bg-background p-6 ${plan.id === "pro" ? "border-2 border-primary" : "border-border"}`}
    >
      <div className="flex min-h-6 items-center justify-between gap-3">
        <h2 className="text-lg font-extrabold">{planLabels[plan.id]}</h2>
        {isCurrent && <span className="tag tag-new">Ta formule</span>}
      </div>
      <p className="mt-4 text-3xl font-extrabold">
        {product ? price(product.amount, product.currency) : "0 FCFA"}
        {product && <span className="text-sm font-medium text-muted-foreground"> / mois</span>}
      </p>
      <p className="mt-2 text-sm text-muted-foreground">{plan.text}</p>
      <ul className="my-6 grid gap-3 text-sm">
        {plan.features.map((feature) => (
          <li key={feature} className="flex gap-2">
            <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
            {feature}
          </li>
        ))}
      </ul>
      <div className="mt-auto">
        {isCurrent && billing.ends_at && (
          <p className="mb-3 text-xs text-muted-foreground">
            Valable jusqu’au {displayDate(billing.ends_at)}.
          </p>
        )}
        <PlanAction id={plan.id} current={billing?.plan} />
      </div>
    </article>
  );
};

export const PricingPage = () => {
  const products = useProducts();
  const billing = useBilling();
  return (
    <PublicLayout>
      <section className="page-title">
        <div className="page-width">
          <div className="eyebrow mb-3 text-muted-foreground">TARIFS</div>
          <h1>Choisis la formule qui t’aide à avancer</h1>
          <p>Paiement au mois, sans prélèvement automatique : tu renouvelles quand tu veux.</p>
        </div>
      </section>
      <div className="page-width section">
        <QueryState query={products}>
          {(list) => (
            <>
              <div className="grid gap-5 lg:grid-cols-3">
                {plans.map((plan) => (
                  <Plan key={plan.id} plan={plan} product={list[plan.id]} billing={billing.data} />
                ))}
              </div>
              <section className="mt-8 flex flex-wrap items-center justify-between gap-5 rounded-lg bg-muted p-6">
                <div className="max-w-xl">
                  <h2 className="flex items-center gap-2 font-extrabold">
                    <FileText className="size-5 shrink-0" aria-hidden />
                    Seulement un CV ?
                  </h2>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Crée un CV à partir de ton profil, modifie-le quand tu veux et télécharge-le en
                    PDF.{" "}
                    {list.cv && `${price(list.cv.amount, list.cv.currency)} par CV, inclus dans Pro.`}
                  </p>
                </div>
                <Button asChild variant="outline" className="h-11">
                  <Link to="/account/cv">Créer mon CV</Link>
                </Button>
              </section>
              <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
                Avec Starter, ton domaine est le domaine d’activité de ton profil au moment de
                l’achat. Tu peux en changer au renouvellement suivant. Le paiement se fait sur la
                page sécurisée de notre prestataire. Les formules sont
                réservées aux comptes candidats. Voir les{" "}
                <Link className="underline" to="/terms">
                  conditions d’utilisation
                </Link>
                .
              </p>
            </>
          )}
        </QueryState>
      </div>
    </PublicLayout>
  );
};
export default PricingPage;
