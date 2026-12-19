import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Button } from "../../components/ui/button";
import { StatusPage } from "../../components/layout/StatusPage";
import { canAccessAdmin } from "./roles";

export const PageLoader = () => (
  <div role="status" className="grid min-h-screen place-items-center text-sm text-muted-foreground">
    Chargement…
  </div>
);

export const RequireAuth = () => {
  const { user, ready } = useAuth();
  const { pathname, search } = useLocation();
  if (!ready) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: pathname + search }} />;
  return <Outlet />;
};

/** À placer sous RequireAuth. La base refuse de toute façon les requêtes non autorisées. */
export const RequireAdmin = () => {
  const { role, accountError, retryAccount } = useAuth();
  if (accountError)
    return (
      <StatusPage title="Vérification impossible" text="Tes droits d’accès n’ont pas pu être vérifiés.">
        <Button onClick={() => void retryAccount()}>Réessayer</Button>
      </StatusPage>
    );
  if (!canAccessAdmin(role))
    return (
      <StatusPage title="Accès refusé" text="Cet espace est réservé à l’administration.">
        <Button asChild>
          <Link to="/account">Mon compte</Link>
        </Button>
      </StatusPage>
    );
  return <Outlet />;
};
