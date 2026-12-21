import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "../../context/AuthContext";
import { listenToNotifications, markRead } from "../../services/notifications";

/** Affiche les notifications dès leur arrivée, sur toutes les pages. Ne rend rien. */
export const NotificationListener = () => {
  const { user } = useAuth();
  const userId = user?.id;
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!userId) return;
    const refresh = (key) => queryClient.invalidateQueries({ queryKey: [key] });
    return listenToNotifications(
      userId,
      (n) => {
        void refresh("notifications");
        // Les listes ouvertes à l'écran se mettent à jour avec la notification.
        if (n.type.startsWith("application_")) {
          void refresh("applications");
          void refresh("jobs");
        }
        if (n.type === "job_match") void refresh("jobs");
        if (n.type === "coaching") void refresh("coaching");
        // Un paiement confirmé ouvre de nouveaux droits.
        if (n.type === "payment") ["billing", "payments", "jobs"].forEach(refresh);
        toast(n.title, {
          description: n.body,
          action: n.link && {
            label: "Voir",
            onClick: () => {
              navigate(n.link);
              markRead(n.id)
                .then(() => refresh("notifications"))
                .catch(console.error);
            },
          },
        });
      },
      () => void refresh("notifications"),
    );
  }, [userId, navigate, queryClient]);

  return null;
};
