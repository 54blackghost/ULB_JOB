import { useState } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminLayout } from "./admin-layout";
import { Pager } from "./pager";
import { Button } from "../ui/button";
import { listContactMessages, listSubscribers, setMessageHandled } from "../../services/site";

const PAGE_SIZE = 20;
const formatDate = (value) => new Date(value).toLocaleDateString("fr-FR", { dateStyle: "medium" });

/** Liste paginée avec ses états : chargement, erreur, vide. */
export const PagedList = ({ title, name, fetchPage, empty, toolbar, children }) => {
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: [name, page].flat(),
    queryFn: () => fetchPage((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1),
    placeholderData: keepPreviousData,
  });
  return (
    <AdminLayout title={title}>
      {toolbar}
      {query.isPending ? (
        <p role="status">Chargement…</p>
      ) : query.isError ? (
        <div role="alert">
          <p className="mb-3">Impossible de charger les données.</p>
          <Button onClick={() => void query.refetch()}>Réessayer</Button>
        </div>
      ) : query.data.rows.length === 0 ? (
        <p className="empty-state">{empty}</p>
      ) : (
        <>
          {children(query.data.rows)}
          <Pager page={page} setPage={setPage} hasMore={page * PAGE_SIZE < query.data.count} />
        </>
      )}
    </AdminLayout>
  );
};

export const AdminNewsletter = () => (
  <PagedList
    title="Newsletter"
    name="subscribers"
    fetchPage={listSubscribers}
    empty="Aucune inscription pour le moment."
  >
    {(rows) => (
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Email</th>
              <th>Inscription</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.id}>
                <td>{s.email}</td>
                <td>{formatDate(s.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </PagedList>
);

export const AdminMessages = () => {
  const queryClient = useQueryClient();
  async function toggle(message) {
    try {
      await setMessageHandled(message.id, !message.is_handled);
      await queryClient.invalidateQueries({ queryKey: ["messages"] });
    } catch (e) {
      console.error(e);
      toast.error("Le message n’a pas pu être mis à jour.");
    }
  }
  return (
    <PagedList
      title="Messages reçus"
      name="messages"
      fetchPage={listContactMessages}
      empty="Aucun message pour le moment."
    >
      {(rows) => (
        <ul className="grid gap-4">
          {rows.map((m) => (
            <li key={m.id} className="rounded-lg border border-border p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-bold break-words">{m.subject}</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {m.name} ·{" "}
                    <a className="underline" href={`mailto:${m.email}`}>
                      {m.email}
                    </a>{" "}
                    · {formatDate(m.created_at)}
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => void toggle(m)}>
                  {m.is_handled ? "Rouvrir" : "Marquer comme traité"}
                </Button>
              </div>
              <p className="mt-4 text-sm leading-relaxed whitespace-pre-line break-words">
                {m.message}
              </p>
            </li>
          ))}
        </ul>
      )}
    </PagedList>
  );
};
