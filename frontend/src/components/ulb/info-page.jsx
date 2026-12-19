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
        "Supprimer tes données",
        "Tu peux demander la suppression de ton compte et de tes données depuis la page de contact.",
      ],
      [
        "Services externes",
        "La connexion avec Google, la création de CV et certaines candidatures passent par des services indépendants, qui ont leurs propres règles de confidentialité.",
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
