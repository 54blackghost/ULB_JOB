import { countries, sectors } from "../jobs/store";
import { fileRules } from "../../services/files";

export const availabilityLabels = {
  unspecified: "Non précisée",
  immediate: "Disponible immédiatement",
  within_month: "Disponible sous un mois",
  open: "À l’écoute d’opportunités",
  unavailable: "Pas disponible",
};
export const skillLevels = {
  beginner: "Débutant",
  intermediate: "Intermédiaire",
  advanced: "Avancé",
  expert: "Expert",
};
export const languageLevels = {
  basic: "Notions",
  intermediate: "Intermédiaire",
  professional: "Professionnel",
  native: "Langue maternelle",
};
const same = (list) => Object.fromEntries(list.map((v) => [v, v]));

// Les longueurs maximales reprennent les contraintes de la base.
export const profileFields = [
  { name: "first_name", label: "Prénom", maxLength: 80, autoComplete: "given-name" },
  { name: "last_name", label: "Nom", maxLength: 80, autoComplete: "family-name" },
  { name: "professional_name", label: "Nom professionnel (facultatif)", maxLength: 120 },
  {
    name: "headline",
    label: "Titre professionnel",
    maxLength: 160,
    placeholder: "Ex. : Développeuse web",
  },
  {
    name: "sector",
    label: "Domaine d’activité",
    options: same(sectors),
    empty: "Non précisé",
    hint: "Choisit tes alertes, et les offres Premium ouvertes par Starter.",
  },
  {
    name: "experience_level",
    label: "Niveau d’expérience",
    options: same(["Débutant / 0 à 2 ans", "2 à 5 ans", "5 à 10 ans", "10 ans et plus"]),
    empty: "Non précisé",
  },
  { name: "country", label: "Pays", options: same(countries), empty: "Non précisé" },
  { name: "city", label: "Ville", maxLength: 80 },
  { name: "availability", label: "Disponibilité", options: availabilityLabels },
  { name: "website_url", label: "Site web", type: "url" },
  { name: "linkedin_url", label: "LinkedIn", type: "url" },
  { name: "github_url", label: "GitHub", type: "url" },
  {
    name: "bio",
    label: "Présentation",
    type: "textarea",
    rows: 6,
    maxLength: 3000,
    hint: "À partir de 150 caractères, ta visibilité augmente.",
  },
];

export const contactFields = [
  { name: "contact_email", label: "Email de contact", type: "email", maxLength: 254 },
  { name: "phone", label: "Téléphone", type: "tel", maxLength: 30, autoComplete: "tel" },
];

export const skillFields = [
  { name: "name", label: "Compétence", required: true, maxLength: 80, placeholder: "Ex. : React" },
  { name: "level", label: "Niveau", options: skillLevels, initial: "intermediate" },
  { name: "years_experience", label: "Années d’expérience", type: "number", min: 0, max: 60, step: 0.5 },
  {
    name: "achievements",
    label: "Réalisations (facultatif)",
    type: "textarea",
    rows: 3,
    maxLength: 1000,
  },
];

export const experienceFields = [
  { name: "title", label: "Poste", required: true, maxLength: 160 },
  { name: "company_name", label: "Entreprise", required: true, maxLength: 160 },
  { name: "location", label: "Lieu", maxLength: 160 },
  { name: "start_date", label: "Début", type: "date", required: true },
  { name: "end_date", label: "Fin (vide si poste actuel)", type: "date" },
  { name: "description", label: "Missions et résultats", type: "textarea", maxLength: 3000 },
];

export const educationFields = [
  { name: "institution", label: "Établissement", required: true, maxLength: 160 },
  { name: "degree", label: "Diplôme", maxLength: 160 },
  { name: "field", label: "Spécialité", maxLength: 160 },
  { name: "start_date", label: "Début", type: "date" },
  { name: "end_date", label: "Fin", type: "date" },
  { name: "description", label: "Description", type: "textarea", rows: 3, maxLength: 2000 },
];

export const languageFields = [
  { name: "language", label: "Langue", required: true, maxLength: 60 },
  { name: "level", label: "Niveau", options: languageLevels, initial: "professional" },
];

export const portfolioFields = [
  { name: "title", label: "Titre", required: true, maxLength: 160 },
  { name: "project_url", label: "Lien du projet", type: "url" },
  {
    name: "image",
    label: "Image",
    type: "file",
    accept: Object.keys(fileRules.portfolio.types).join(","),
    hint: fileRules.portfolio.label,
  },
  { name: "description", label: "Description", type: "textarea", maxLength: 2000 },
];

const month = (date) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("fr-FR", { month: "short", year: "numeric" });

export const period = (start, end, openEnded = "") =>
  [start && month(start), end ? month(end) : openEnded].filter(Boolean).join(" – ");

export const displayName = (profile) =>
  profile.professional_name ||
  [profile.first_name, profile.last_name].filter(Boolean).join(" ") ||
  "Membre ULB JOB";
