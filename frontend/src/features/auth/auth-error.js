const messages = {
  invalid_credentials: "Email ou mot de passe incorrect.",
  email_not_confirmed: "Confirme d’abord ton adresse grâce au lien reçu par email.",
  user_already_exists: "Un compte existe déjà avec cette adresse.",
  email_exists: "Un compte existe déjà avec cette adresse.",
  weak_password: "Ce mot de passe est trop faible. Choisis-en un plus long et plus varié.",
  same_password: "Choisis un mot de passe différent de l’ancien.",
  over_email_send_rate_limit: "Trop d’emails envoyés. Réessaie dans quelques minutes.",
  over_request_rate_limit: "Trop de tentatives. Réessaie dans quelques minutes.",
  email_address_invalid: "Cette adresse email n’est pas valide.",
  signup_disabled: "Les inscriptions sont momentanément fermées.",
};

export const authError = (error) => {
  if (messages[error?.code]) return messages[error.code];
  if (error?.name === "AuthRetryableFetchError" || error instanceof TypeError)
    return "Connexion au serveur impossible. Vérifie ta connexion internet.";
  console.error(error);
  return "Une erreur est survenue. Réessaie dans un instant.";
};
