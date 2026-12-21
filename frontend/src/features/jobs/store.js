// Constantes et petites fonctions liées aux offres. Les données viennent de services/jobs.js.
export const countries = [
  "Cameroun", "Sénégal", "Côte d’Ivoire", "Gabon", "Rwanda", "Kenya", "Nigeria", "Ghana", "Bénin",
  "Togo", "Burkina Faso", "Mali", "Niger", "Tchad", "Congo", "RD Congo", "Guinée", "Madagascar",
  "Maroc", "Tunisie", "Algérie", "Afrique du Sud", "Égypte", "Éthiopie", "Tanzanie", "Ouganda",
  "Zambie", "Maurice", "Autre pays africain",
];
export const contracts = ["CDI", "CDD", "Stage", "Freelance", "Mission", "Temps partiel"];
export const locationTypes = ["Sur site", "À distance", "Hybride"];
export const experienceLevels = [
  "Débutant / 0 à 2 ans", "2 à 5 ans", "5 à 10 ans", "10 ans et plus", "Tous niveaux",
];
// Domaines communs aux profils et aux offres : ils servent aux alertes des abonnés.
export const sectors = [
  "Administration et secrétariat", "Agriculture et élevage", "Artisanat et métiers manuels",
  "Banque, finance et assurance", "BTP et construction", "Commerce et vente",
  "Communication et marketing", "Comptabilité et gestion", "Design et création",
  "Droit et juridique", "Éducation et formation", "Énergie et environnement",
  "Hôtellerie et restauration", "Industrie et maintenance", "Informatique et numérique",
  "ONG et développement", "Ressources humaines", "Santé et social", "Sécurité",
  "Télécommunications", "Tourisme et événementiel", "Transport et logistique", "Autre",
];
export const currencies = ["XAF", "XOF", "EUR", "USD", "KES", "GHS", "NGN", "ZAR"];

export const statusLabels = {
  draft: "Brouillon",
  published: "Publiée",
  archived: "Archivée",
  expired: "Expirée",
  suspended: "Suspendue",
};

// Comme dans la base, la date limite est comparée au jour UTC.
export const todayIso = () => new Date().toISOString().slice(0, 10);

/** « Expirée » n'est pas un statut enregistré : cela se déduit de la date limite. */
export const effectiveStatus = (job, today = todayIso()) =>
  job.status === "published" && job.deadline && job.deadline < today ? "expired" : job.status;

export const safeExternalUrl = (url) => {
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : "";
  } catch {
    return "";
  }
};

export const initials = (name) =>
  name
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("");

export const displayDate = (s) =>
  s
    ? new Date(`${s.slice(0, 10)}T12:00:00`).toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Non précisée";
