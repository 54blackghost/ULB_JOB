import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { AdminLayout } from "../../components/admin/admin-layout";
import { Button } from "../../components/ui/button";
import { useAccount } from "../../features/auth/session";
import { roles, roleLabels } from "../../features/auth/roles";

export function AdminUsers() {
  const { user } = useAccount();
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState("");
  const list = useServerFn(listAccounts);
  const change = useServerFn(changeAccountRole);
  const query = useQuery({ queryKey: ["accounts", page], queryFn: () => list({ data: { page } }) });
  async function update(userId, role) {
    setBusy(userId);
    try {
      await change({ data: { userId, role } });
      await query.refetch();
      toast.success("Rôle mis à jour.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Modification impossible.");
    } finally {
      setBusy("");
    }
  }
  return (
    <AdminLayout title="Utilisateurs">
      {query.isPending ? (
        <p>Chargement des comptes…</p>
      ) : query.isError ? (
        <div role="alert">
          <p>Impossible de charger les comptes.</p>
          <Button onClick={() => void query.refetch()}>Réessayer</Button>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  <th className="p-3">Email</th>
                  <th className="p-3">Confirmation</th>
                  <th className="p-3">Rôle</th>
                </tr>
              </thead>
              <tbody>
                {query.data.users.map((account) => (
                  <tr className="border-b border-border" key={account.id}>
                    <td className="p-3">{account.email}</td>
                    <td className="p-3">{account.confirmed ? "Confirmé" : "En attente"}</td>
                    <td className="p-3">
                      <select
                        aria-label={`Rôle de ${account.email}`}
                        className="rounded-md border border-input bg-background p-2"
                        value={account.role}
                        disabled={busy !== "" || account.id === user?.id || !account.confirmed}
                        onChange={(e) => {
                          const role = roles.find((r) => r === e.target.value);
                          if (role) void update(account.id, role);
                        }}
                      >
                        {roles.map((role) => (
                          <option key={role} value={role}>
                            {roleLabels[role]}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-5 flex gap-3">
            <Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>
              Précédent
            </Button>
            <Button
              variant="outline"
              disabled={!query.data.hasMore}
              onClick={() => setPage(page + 1)}
            >
              Suivant
            </Button>
          </div>
        </>
      )}
    </AdminLayout>
  );
}

export default AdminUsers;
