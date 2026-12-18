import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  LayoutDashboard,
  BriefcaseBusiness,
  Plus,
  Tags,
  Building2,
  Mail,
  Settings,
  ArrowLeft,
  ShieldCheck as ShieldCheckIcon,
} from "lucide-react";
import { Button } from "../../components/ui/button";
import { useAccount } from "../../features/auth/session";
import { canManageUsers } from "../../features/auth/roles";
import { Brand } from "../../components/layout/Brand";
import {} from "../../features/jobs/store";

export const AdminLayout = ({ children, title, action }) => {
  const { role, signOut } = useAccount();
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Brand />
        <nav aria-label="Administration">
          <Link to="/admin" >
            <LayoutDashboard size={17} />
            Vue d’ensemble
          </Link>
          <Link to="/admin/jobs" >
            <BriefcaseBusiness size={17} />
            Gestion des offres
          </Link>
          <Link to="/admin/jobs/new">
            <Plus size={17} />
            Ajouter une offre
          </Link>
          <Link to="/admin/categories">
            <Tags size={17} />
            Catégories
          </Link>
          <Link to="/admin/companies">
            <Building2 size={17} />
            Entreprises et organismes
          </Link>
          <Link to="/admin/newsletter">
            <Mail size={17} />
            Newsletter
          </Link>
          <Link to="/admin/settings">
            <Settings size={17} />
            Paramètres
          </Link>
          {canManageUsers(role) && (
            <Link to="/admin/users">
              <ShieldCheckIcon />
              Utilisateurs et rôles
            </Link>
          )}
          <Link to="/account">Mon compte</Link>
          <Button
            variant="outline"
            className="text-foreground"
            onClick={() => void signOut().catch((e) => toast.error(e.message))}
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
        <p className="demo-notice">
          Données de démonstration · accès réservé à l’administration. Les modifications restent
          dans ce navigateur. Ne renseignez aucune donnée sensible.
        </p>
        {children}
      </main>
    </div>
  );
}

export default AdminLayout;
