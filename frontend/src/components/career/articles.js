import { FileText, GraduationCap, Search, Users } from "lucide-react";

export const articles = [
  {
    slug: "reussir-son-entretien",
    title: "Réussir son entretien : les bons réflexes",
    category: "ENTRETIEN",
    icon: Users,
    intro: "Prépare-toi avec confiance et montre ce qui fait ta différence.",
    body: [
      "Renseigne-toi sur l’organisation, ses projets et les missions du poste. Relis l’annonce et repère les compétences prioritaires.",
      "Prépare trois exemples concrets de tes expériences : une difficulté surmontée, une collaboration réussie et un résultat dont tu es fier.",
      "Entraîne-toi à présenter ton parcours en deux minutes. Une réponse claire vaut mieux qu’un discours appris par cœur.",
      "Prépare des questions sur l’équipe, les priorités du poste et les prochaines étapes. Après l’entretien, envoie un court message de remerciement.",
    ],
  },
  {
    slug: "construire-un-cv",
    title: "Un CV qui met ton talent en valeur",
    category: "CV & CANDIDATURE",
    icon: FileText,
    intro: "Un parcours clair, des expériences concrètes et un CV qui te ressemble.",
    body: [
      "Adapte le titre de ton CV au poste visé et rends tes coordonnées faciles à trouver.",
      "Présente tes expériences de la plus récente à la plus ancienne. Décris tes actions et leurs résultats sans inventer de chiffres.",
      "Sélectionne les compétences pertinentes pour l’annonce. Pour un premier emploi, les projets étudiants, stages et engagements associatifs comptent aussi.",
      "Vérifie l’orthographe, garde une mise en page lisible et exporte ton CV en PDF. Un nom de fichier clair facilite sa lecture.",
    ],
  },
  {
    slug: "recherche-emploi",
    title: "Donne un nouvel élan à ta recherche",
    category: "RECHERCHE D’EMPLOI",
    icon: Search,
    intro: "Construis une recherche ciblée et avance, une candidature à la fois.",
    body: [
      "Définis les métiers, les villes et les modes de travail qui correspondent à tes objectifs.",
      "Tiens un tableau simple de tes candidatures : poste, entreprise, date d’envoi et prochaine action.",
      "Personnalise chaque candidature en montrant le lien entre tes expériences et les besoins de l’organisation.",
      "Échange avec ton réseau, développe tes compétences et préserve des temps de repos. Une recherche régulière est plus durable qu’une course permanente.",
    ],
  },
  {
    slug: "developper-ses-competences",
    title: "Les compétences qui ouvrent des portes",
    category: "DÉVELOPPEMENT",
    icon: GraduationCap,
    intro: "Apprends, pratique et construis les compétences de demain.",
    body: [
      "Observe les compétences demandées dans les offres de ton secteur et choisis une priorité.",
      "Privilégie un apprentissage concret : un projet, une étude de cas ou un exercice régulier.",
      "Documente tes réalisations dans un portfolio et demande des retours à des personnes de confiance.",
      "Les compétences humaines sont essentielles : communication, organisation, collaboration et capacité à apprendre.",
    ],
  },
];
export default articles;