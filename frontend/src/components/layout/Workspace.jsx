import { Button } from "../ui/button";
import { PublicLayout } from "./PublicLayout";

/** Page d'un espace connecté : en-tête, action éventuelle et contenu. */
export const Workspace = ({ eyebrow = "MON ESPACE", title, text, action, children }) => (
  <PublicLayout>
    <section className="page-title">
      <div className="page-width flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0 break-words">
          <div className="eyebrow mb-3 text-muted-foreground">{eyebrow}</div>
          <h1>{title}</h1>
          {text && <p>{text}</p>}
        </div>
        {action}
      </div>
    </section>
    <div className="page-width section">{children}</div>
  </PublicLayout>
);

/** Affiche le chargement ou l'erreur d'une requête, sinon children(données). */
export const QueryState = ({ query, children }) => {
  if (query.isPending)
    return (
      <div role="status">
        <span className="sr-only">Chargement…</span>
        <div className="h-48 animate-pulse rounded-lg bg-muted" />
      </div>
    );
  if (query.isError)
    return (
      <div role="alert" className="empty-state">
        <p className="mb-4">Impossible de charger les données.</p>
        <Button onClick={() => void query.refetch()}>Réessayer</Button>
      </div>
    );
  return children(query.data);
};
