/** Extrait les données d'une réponse Supabase, ou lève son erreur. */
export const unwrap = ({ data, error }) => {
  if (error) throw error;
  return data;
};

/** Erreur dont le message peut être montré tel quel. */
export class UserError extends Error {}

const messages = {
  23503: "Cet élément est encore utilisé et ne peut pas être supprimé.",
  23505: "Cet élément existe déjà.",
  23514: "Une information n’est pas valide. Vérifie les champs.",
  PGRST116: "Élément introuvable ou action non autorisée.",
};

export const errorMessage = (error) => {
  if (error instanceof UserError) return error.message;
  console.error(error);
  if (messages[error?.code]) return messages[error.code];
  // Espace de stockage absent : un fichier SQL n'a pas encore été exécuté dans Supabase.
  if (/bucket not found/i.test(error?.message ?? ""))
    return "L’envoi de fichiers n’est pas encore configuré sur le serveur. Réessaie plus tard.";
  // Les règles métier de la base (triggers) renvoient déjà un message en français.
  if (error?.code === "P0001") return error.message;
  if (error?.code === "42501")
    return /row-level security|permission denied/.test(error.message)
      ? "Cette action n’est pas autorisée."
      : error.message;
  return "L’opération a échoué. Réessaie dans un instant.";
};
