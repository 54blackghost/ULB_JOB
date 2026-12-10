import { Mail } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useData } from "@/features/jobs/store";

import { PublicLayout } from "./public-layout";

export function InfoPage({ type }: { type: "privacy" | "terms" | "contact" }) {
  const { data } = useData();
  const titles = {
    privacy: "Politique de confidentialité",
    terms: "Conditions d’utilisation",
    contact: "Contacte ULB JOB",
  };

  return (
    <PublicLayout>
      <section className="page-title">
        <div className="page-width">
          <h1>{titles[type]}</h1>
        </div>
      </section>
      <article className="page-width section prose-job max-w-3xl">
        {type === "privacy" ? (
          <>
            <h2>Ton compte et tes données</h2>
            <p>
              Les comptes et leurs rôles sont conservés avec Lovable Cloud. Les emails de
              confirmation et de récupération permettent de sécuriser l’accès à ton compte. Les
              annonces de démonstration, les paramètres et la newsletter simulée restent dans ton
              navigateur ; la newsletter n’envoie aucun email.
            </p>
            <h2>Effacer les données</h2>
            <p>
              Tu peux supprimer ces données dans les paramètres de l’administration ou en effaçant
              les données du site dans ton navigateur.
            </p>
            <h2>Services externes</h2>
            <p>
              Les liens de candidature et de création de CV mènent vers des services indépendants,
              qui disposent de leurs propres règles de confidentialité.
            </p>
          </>
        ) : type === "terms" ? (
          <>
            <h2>Utilisation de la démonstration</h2>
            <p>
              ULB JOB présente une interface de découverte d’opportunités professionnelles. Les
              annonces initiales et les organismes sont fictifs, et ne doivent pas être interprétés
              comme des offres de recrutement réelles.
            </p>
            <h2>Publication et candidatures</h2>
            <p>
              Les offres sont éditorialisées par l’administrateur. Aucun compte recruteur n’est
              proposé. Les candidatures actives se font uniquement sur le site externe renseigné
              dans une annonce publiée et non expirée.
            </p>
            <h2>Administration locale</h2>
            <p>
              L’administration est réservée aux administrateurs et super-administrateurs. Seuls les
              super-administrateurs peuvent attribuer les rôles. Les annonces et paramètres restent
              des données locales de démonstration et ne doivent pas contenir de données sensibles.
              Aucun paiement n’est actuellement prélevé.
            </p>
          </>
        ) : (
          <>
            <h2>Une question ou une suggestion ?</h2>
            <p>Le talent africain mérite les meilleures opportunités.</p>
            {data.settings.contactEmail ? (
              <Button asChild className="mt-6">
                <a href={`mailto:${data.settings.contactEmail}`}>
                  <Mail />
                  {data.settings.contactEmail}
                </a>
              </Button>
            ) : (
              <p className="mt-5 text-muted-foreground">
                Les coordonnées de contact ne sont pas encore renseignées.
              </p>
            )}
          </>
        )}
      </article>
    </PublicLayout>
  );
}
