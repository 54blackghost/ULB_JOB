import { toast } from "sonner";
import {} from "lucide-react";
import {} from "../../features/jobs/store";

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

