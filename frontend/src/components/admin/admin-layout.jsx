import { Link, NavLink } from "react-router-dom";
import { toast } from "sonner";
import {
  LayoutDashboard,
  BriefcaseBusiness,
  Plus,
  Tags,
  Building2,
  Mail,
  MessageSquare,
  Settings,
  ArrowLeft,
  ShieldCheck as ShieldCheckIcon,
} from "lucide-react";
import { Button } from "../../components/ui/button";
import { useAuth } from "../../context/AuthContext";
import { Brand } from "../../components/layout/Brand";

export const AdminLayout = ({ children, title, action, demo = false }) => {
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
          <NavLink to="/admin/categories" end>
            <Tags size={17} />
            Catégories
          </NavLink>
          <NavLink to="/admin/companies" end>
            <Building2 size={17} />
            Entreprises et organismes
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
          {action}
        </div>
        {demo && (
          <p className="demo-notice">
            Offres de démonstration : les modifications de cette page restent dans ce navigateur et
            ne sont pas encore enregistrées dans la base. Ne renseignez aucune donnée sensible.
          </p>
        )}
        {children}
      </main>
    </div>
  );
}

export default AdminLayout;
