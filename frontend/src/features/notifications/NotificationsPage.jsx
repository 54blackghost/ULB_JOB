import { useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, BriefcaseBusiness, Check, CheckCheck, ChevronLeft, Send, Trash2, UserRound, CreditCard, LifeBuoy } from "lucide-react";
import { toast } from "sonner";
import { Pager } from "../../components/admin/pager";
import { QueryState, Workspace } from "../../components/layout/Workspace";
import { Button } from "../../components/ui/button";
import { useAuth } from "../../context/AuthContext";
import { errorMessage } from "../../services/errors";
import {
  deleteNotification,
  markAllRead,
  markRead,
  NOTIFICATIONS_PAGE,
  useNotifications,
  useUnreadCount,
} from "../../services/notifications";

const iconOf = (type) =>
  type.startsWith("application_")
    ? Send
    : ({ job_match: BriefcaseBusiness, profile: UserRound, payment: CreditCard, coaching: LifeBuoy }[type] ?? Bell);

const moment = (date) =>
  new Date(date).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });

const Item = ({ notification: n, run }) => {
  const Icon = iconOf(n.type);
  const unread = !n.read_at;
  return (
    <li className={`flex items-start gap-3 rounded-lg border border-border p-4 ${unread ? "bg-info-soft" : ""}`}>
      <Icon className="mt-0.5 shrink-0 text-secondary" size={18} aria-hidden />
      <div className="min-w-0 flex-1 text-sm break-words">
        {unread && <span className="sr-only">Non lue : </span>}
        {n.link ? (
          <Link
            to={n.link}
            className={`hover:underline ${unread ? "font-bold" : ""}`}
            onClick={() => unread && void run(() => markRead(n.id))}
          >
            {n.title}
          </Link>
        ) : (
          <span className={unread ? "font-bold" : ""}>{n.title}</span>
        )}
        {n.body && <p className="mt-1">{n.body}</p>}
        <p className="mt-1 text-xs text-muted-foreground">{moment(n.created_at)}</p>
      </div>
      <div className="flex shrink-0">
        {unread && (
          <Button
            variant="ghost"
            size="icon"
            title="Marquer comme lue"
            aria-label={`Marquer comme lue : ${n.title}`}
            onClick={() => void run(() => markRead(n.id))}
          >
            <Check />
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          title="Supprimer"
          aria-label={`Supprimer : ${n.title}`}
          onClick={() => void run(() => deleteNotification(n.id))}
        >
          <Trash2 />
        </Button>
      </div>
    </li>
  );
};

export const NotificationsPage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const query = useNotifications(user.id, page);
  const { data: unread = 0 } = useUnreadCount(user.id);

  async function run(action) {
    try {
      await action();
      await queryClient.invalidateQueries({ queryKey: ["notifications"] });
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <Workspace
      title="Notifications"
      text={unread ? `${unread} non lue${unread > 1 ? "s" : ""}` : "Tu es à jour."}
      action={
        unread > 0 && (
          <Button variant="outline" onClick={() => void run(markAllRead)}>
            <CheckCheck />
            Tout marquer comme lu
          </Button>
        )
      }
    >
      <Link to="/account" className="section-link mb-7">
        <ChevronLeft />
        Mon compte
      </Link>
      <QueryState query={query}>
        {({ items, count }) => (
          <>
            {items.length ? (
              <ul className="grid gap-3">
                {items.map((n) => (
                  <Item key={n.id} notification={n} run={run} />
                ))}
              </ul>
            ) : (
              <p className="empty-state">Aucune notification à afficher.</p>
            )}
            <Pager page={page} setPage={setPage} hasMore={page * NOTIFICATIONS_PAGE < count} />
          </>
        )}
      </QueryState>
      <p className="mt-8 text-xs text-muted-foreground">
        Les alertes d’offres se règlent dans{" "}
        <Link className="underline" to="/account/profile">
          ton profil
        </Link>
        .
      </p>
    </Workspace>
  );
};
export default NotificationsPage;
