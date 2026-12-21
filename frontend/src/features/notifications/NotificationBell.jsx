import { Link } from "react-router-dom";
import { Bell } from "lucide-react";
import { Button } from "../../components/ui/button";
import { useAuth } from "../../context/AuthContext";
import { useUnreadCount } from "../../services/notifications";

export const NotificationBell = ({ className = "" }) => {
  const { user } = useAuth();
  const { data: unread = 0 } = useUnreadCount(user?.id);
  if (!user) return null;
  return (
    <Button asChild variant="ghost" size="icon" className={`relative ${className}`}>
      <Link
        to="/account/notifications"
        aria-label={
          unread ? `Notifications, ${unread} non lue${unread > 1 ? "s" : ""}` : "Notifications"
        }
      >
        <Bell />
        {unread > 0 && (
          <span
            aria-hidden
            className="absolute -top-0.5 -right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] leading-none font-bold text-white"
          >
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </Link>
    </Button>
  );
};
