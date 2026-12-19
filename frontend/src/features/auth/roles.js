// Mêmes valeurs que le type public.app_role dans la base.
export const roleLabels = {
  candidate: "Candidat",
  recruiter: "Recruteur",
  company: "Entreprise",
  admin: "Administrateur",
  super_admin: "Super-administrateur",
};
export const roles = Object.keys(roleLabels);

/** Types de compte qu'un membre peut choisir lui-même. */
export const accountTypes = [
  { value: "candidate", label: "Candidat", text: "Je cherche une opportunité" },
  { value: "recruiter", label: "Recruteur", text: "Je recrute pour une entreprise" },
  { value: "company", label: "Entreprise", text: "Je représente mon entreprise" },
];

// Ces fonctions ne servent qu'à l'affichage : les vraies permissions sont dans la base (RLS).
export const canAccessAdmin = (role) => role === "admin" || role === "super_admin";
export const canRecruit = (role) => role === "recruiter" || role === "company" || canAccessAdmin(role);
export const canManageRoles = (role) => role === "super_admin";
