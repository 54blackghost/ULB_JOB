import { toast } from "sonner";

export const guarded = (action, message) => {
  try {
    action();
    toast.success(message);
  } catch {
    toast.error(
      "Impossible d’enregistrer les données locales. Vérifiez l’espace disponible dans le navigateur.",
    );
  }
}

