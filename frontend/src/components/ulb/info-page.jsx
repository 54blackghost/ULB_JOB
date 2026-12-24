import { PublicLayout } from "../layout/PublicLayout";

const content = {
  privacy: {
    title: "Politique de confidentialité",
    sections: [
      [
        "Ton compte et tes données",
        "Ton compte et les informations que tu renseignes sont enregistrés chez notre hébergeur de données, Supabase. Les emails de confirmation et de récupération servent à sécuriser ton accès.",
      ],
      [
        "Qui voit ton profil",
        "Ton profil est masqué par défaut. Ton téléphone, ton email et ton CV ne sont accessibles qu’à toi, à l’administration et aux recruteurs auprès desquels tu postules.",
      ],
      [
        "Newsletter et messages",
        "L’adresse laissée pour la newsletter et les messages envoyés par le formulaire de contact sont lus uniquement par l’administration d’ULB JOB.",
      ],
      [
        "Tes CV et tes paiements",
        "Les CV créés sur le site ne sont visibles que par toi, sauf si tu les joins à une candidature. Les paiements passent par SasPay : nous lui transmettons ton nom, ton email et le montant. Nous gardons l’historique des achats, mais jamais tes codes ni ton numéro de carte.",
      ],
      [
        "Supprimer tes données",
        "Tu peux demander la suppression de ton compte et de tes données depuis la page de contact.",
      ],
      [
        "Services externes",
        "La connexion avec Google, le paiement et certaines candidatures passent par des services indépendants, qui ont leurs propres règles de confidentialité.",
      ],
    ],
  },
  terms: {
    title: "Conditions d’utilisation",
    sections: [
      [
        "Offres publiées",
        "Les offres sont publiées par les recruteurs, sous leur responsabilité. Elles doivent correspondre à des recrutements réels. ULB JOB peut suspendre une offre ou une entreprise qui ne respecte pas ces conditions.",
      ],
      [
        "Ton compte",
        "Tu es responsable des informations que tu publies et de la confidentialité de ton mot de passe. Un compte utilisé de façon abusive peut être suspendu.",
      ],
      [
        "Formules et paiements",
        "Les prix sont affichés sur la page Tarifs avant chaque achat. Starter et Pro durent un mois à partir du paiement et ne sont pas renouvelés automatiquement. Si tu passes de Starter à Pro, les jours Starter restants sont reportés après la période Pro. Un paiement de CV donne droit à un CV, modifiable et téléchargeable sans limite.",
      ],
      [
        "Offres Premium et accompagnement",
        "Les offres Premium sont choisies selon leur salaire ou par l’équipe ULB JOB. Pro les ouvre toutes. Starter ouvre celles du domaine d’activité indiqué dans ton profil au moment de l’achat. La formule Pro comprend jusqu’à 10 heures d’accompagnement par mois, non reportables. Aucune formule ne garantit un entretien ou une embauche.",
      ],
      [
        "Candidatures",
        "ULB JOB met en relation candidats et recruteurs. La plateforme ne garantit ni entretien ni embauche.",
      ],
    ],
  },
};

export function InfoPage({ type }) {
  const { title, sections } = content[type];
  return (
    <PublicLayout>
      <section className="page-title">
        <div className="page-width">
          <h1>{title}</h1>
        </div>
      </section>
      <article className="page-width section prose-job max-w-3xl">
        {sections.map(([heading, text]) => (
          <div key={heading}>
            <h2>{heading}</h2>
            <p>{text}</p>
          </div>
        ))}
      </article>
    </PublicLayout>
  );
}
