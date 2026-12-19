// Clés et points renvoyés par get_my_dashboard (voir supabase/ulb_job_database.sql, étape 15).
const steps = [
  ["skills", 20, "Ajoute tes compétences", "competences"],
  ["experience", 15, "Ajoute une expérience professionnelle", "experiences"],
  ["photo", 10, "Ajoute une photo de profil", "photo"],
  ["headline", 10, "Indique ton titre professionnel", "informations"],
  ["bio", 10, "Rédige ta présentation", "informations"],
  ["education", 10, "Ajoute une formation ou un diplôme", "formations"],
  ["portfolio", 10, "Présente une réalisation", "portfolio"],
  ["cv", 10, "Dépose ton CV", "cv"],
  ["contact", 5, "Renseigne ton téléphone", "coordonnees"],
];

/** Étapes restantes, de la plus rentable à la moins rentable. */
export const suggestions = (details = {}) =>
  steps
    .filter(([key]) => !details[key])
    .map(([key, points, label, anchor]) => ({ key, points, label, anchor }));

export const progressLabel = (completion) => {
  if (completion >= 100) return "Profil complet";
  if (completion >= 70) return "Presque terminé";
  if (completion >= 35) return "En bonne voie";
  return "Profil à construire";
};
