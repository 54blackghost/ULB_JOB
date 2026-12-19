import { Link } from "react-router-dom";
import { StatusPage } from "../components/layout/StatusPage";
import { Button } from "../components/ui/button";

export default function NotFoundPage() {
  return (
    <StatusPage title="Page introuvable" text="Cette page n’existe pas ou a été déplacée.">
      <Button asChild>
        <Link to="/">Retour à l’accueil</Link>
      </Button>
      <Button asChild variant="outline">
        <Link to="/jobs">Voir les offres</Link>
      </Button>
    </StatusPage>
  );
}
