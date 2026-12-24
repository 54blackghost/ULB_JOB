import { Link, NavLink } from "react-router-dom";
import { toast } from "sonner";
import {
  LayoutDashboard,
  BriefcaseBusiness,
  Plus,
  ClipboardPaste,
  Tags,
  Building2,
  CreditCard,
  LifeBuoy,
  Mail,
  Flag,
  MessageSquare,
  Settings,
  ArrowLeft,
  ShieldCheck as ShieldCheckIcon,
} from "lucide-react";
import { Button } from "../../components/ui/button";
import { useAuth } from "../../context/AuthContext";
import { NotificationBell } from "../../features/notifications/NotificationBell";
import { Brand } from "../../components/layout/Brand";

export const AdminLayout = ({ children, title, action }) => {
  const { signOut } = useAuth();
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Brand />
        <nav aria-label="Administration">
          <NavLink to="/admin" end>
            <LayoutDashboard size={17} />
            Vue d’ensemble
          </NavLink>
          <NavLink to="/admin/jobs" end>
            <BriefcaseBusiness size={17} />
            Gestion des offres
          </NavLink>
          <NavLink to="/admin/jobs/new" end>
            <Plus size={17} />
            Ajouter une offre
          </NavLink>
          <NavLink to="/admin/jobs/import" end>
            <ClipboardPaste size={17} />
            Importer une annonce
          </NavLink>
          <NavLink to="/admin/categories" end>
            <Tags size={17} />
            Catégories
          </NavLink>
          <NavLink to="/admin/companies" end>
            <Building2 size={17} />
            Entreprises et organismes
          </NavLink>
          <NavLink to="/admin/payments" end>
            <CreditCard size={17} />
            Paiements
          </NavLink>
          <NavLink to="/admin/coaching" end>
            <LifeBuoy size={17} />
            Accompagnement
          </NavLink>
          <NavLink to="/admin/newsletter" end>
            <Mail size={17} />
            Newsletter
          </NavLink>
          <NavLink to="/admin/settings" end>
            <Settings size={17} />
            Paramètres
          </NavLink>
          <NavLink to="/admin/messages" end>
            <MessageSquare size={17} />
            Messages reçus
          </NavLink>
          <NavLink to="/admin/reports" end>
            <Flag size={17} />
            Signalements
          </NavLink>
          <NavLink to="/admin/users" end>
            <ShieldCheckIcon size={17} />
            Utilisateurs et rôles
          </NavLink>
          <Link to="/account">Mon compte</Link>
          <Button
            variant="outline"
            className="text-foreground"
            onClick={() => void signOut().catch(() => toast.error("La déconnexion a échoué. Réessaie."))}
          >
            Se déconnecter
          </Button>
          <Link to="/">
            <ArrowLeft size={17} />
            Retour au site
          </Link>
        </nav>
      </aside>
      <main className="admin-main">
        <div className="admin-top">
          <div>
            <p className="eyebrow text-muted-foreground mb-2">ULB JOB · ADMINISTRATION</p>
            <h1>{title}</h1>
          </div>
          <div className="flex items-center gap-3">
            {action}
            <NotificationBell />
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}

export default AdminLayout;
