import { useState } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminLayout } from "./admin-layout";
import { Pager } from "./pager";
import { Button } from "../ui/button";
import { useAuth } from "../../context/AuthContext";
import { canAccessAdmin, canManageRoles, roles, roleLabels } from "../../features/auth/roles";
import { listAccounts, setUserRole, setUserSuspended } from "../../services/accounts";

const PAGE_SIZE = 50; // fixé par admin_list_accounts

export function AdminUsers() {
  const { user, role: myRole } = useAuth();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const query = useQuery({
    queryKey: ["accounts", page, search],
    queryFn: () => listAccounts(page, search),
    placeholderData: keepPreviousData,
  });

  async function run(action, message) {
    setBusy(true);
    try {
      await action();
      await queryClient.invalidateQueries({ queryKey: ["accounts"] });
      toast.success(message);
    } catch (e) {
      console.error(e);
      toast.error("Modification impossible.");
    } finally {
      setBusy(false);
    }
  }

  const roleCell = (account) =>
    canManageRoles(myRole) && account.id !== user.id ? (
      <select
        aria-label={`Rôle de ${account.email}`}
        className="rounded-md border border-input bg-background p-2"
        value={account.role}
        disabled={busy}
        onChange={(e) =>
          void run(() => setUserRole(account.id, e.target.value), "Rôle mis à jour.")
        }
      >
        {roles.map((r) => (
          <option key={r} value={r}>
            {roleLabels[r]}
          </option>
        ))}
      </select>
    ) : (
      roleLabels[account.role]
    );

  const accessCell = (account) => {
    if (account.id === user.id) return "Ton compte";
    if (canAccessAdmin(account.role) && !canManageRoles(myRole)) return "Protégé";
    return (
      <Button
        size="sm"
        variant="outline"
        disabled={busy}
        onClick={() =>
          void run(
            () => setUserSuspended(account.id, !account.is_suspended),
            account.is_suspended ? "Compte réactivé." : "Compte suspendu.",
          )
        }
      >
        {account.is_suspended ? "Réactiver" : "Suspendre"}
      </Button>
    );
  };

  return (
    <AdminLayout title="Utilisateurs et rôles">
      <form
        className="mb-6 flex flex-wrap gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setSearch(draft.trim());
        }}
      >
        <input
          className="field max-w-sm"
          type="search"
          aria-label="Rechercher un email"
          placeholder="Rechercher un email…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <Button type="submit" variant="outline" className="h-11">
          Rechercher
        </Button>
      </form>
      {query.isPending ? (
        <p role="status">Chargement des comptes…</p>
      ) : query.isError ? (
        <div role="alert">
          <p className="mb-3">Impossible de charger les comptes.</p>
          <Button onClick={() => void query.refetch()}>Réessayer</Button>
        </div>
      ) : (
        <>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Confirmation</th>
                  <th>Rôle</th>
                  <th>Accès</th>
                </tr>
              </thead>
              <tbody>
                {query.data.map((account) => (
                  <tr key={account.id}>
                    <td>{account.email}</td>
                    <td>{account.confirmed ? "Confirmé" : "En attente"}</td>
                    <td>{roleCell(account)}</td>
                    <td>{accessCell(account)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {query.data.length === 0 && <p className="empty-state">Aucun compte trouvé.</p>}
          </div>
          <Pager
            page={page}
            setPage={setPage}
            hasMore={page * PAGE_SIZE < (query.data[0]?.total ?? 0)}
          />
        </>
      )}
    </AdminLayout>
  );
}

export default AdminUsers;
