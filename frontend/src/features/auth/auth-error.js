export const authError = (error) => {
  return error instanceof Error
    ? error.message === "Invalid login credentials"
      ? "Email ou mot de passe incorrect."
      : error.message
    : "Une erreur est survenue.";
}