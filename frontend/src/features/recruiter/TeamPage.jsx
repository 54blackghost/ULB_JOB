import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, LogOut, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmModal } from "../../components/admin/confirm-modal";
import { QueryState, Workspace } from "../../components/layout/Workspace";
import { Button } from "../../components/ui/button";
import { useAuth } from "../../context/AuthContext";
import {
  addTeamMember,
  fetchTeam,
  memberLabels,
  removeTeamMember,
  setMemberRole,
  useMyCompanies,
} from "../../services/companies";
import { errorMessage } from "../../services/errors";
import { EntityForm } from "../profile/EntityForm";

const addFields = [
  { name: "email", label: "Email du compte", type: "email", required: true, maxLength: 254 },
  { name: "role", label: "Rôle", options: memberLabels, initial: "recruiter" },
];

const Member = ({ member: m, self, owner, onRole, onRemove }) => {
  const name = m.full_name ?? m.email;
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-4 text-sm">
      <div className="min-w-0 flex-1 basis-52 break-words">
        <strong>
          {name}
          {self && " (toi)"}
        </strong>
        {m.full_name && <p className="mt-1 text-xs text-muted-foreground">{m.email}</p>}
      </div>
      {owner && !self ? (
        <select
          className="field w-auto!"
          aria-label={`Rôle de ${name}`}
          value={m.role}
          onChange={(e) => onRole(e.target.value)}
        >
          {Object.entries(memberLabels).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      ) : (
        <span className="tag">{memberLabels[m.role]}</span>
      )}
      {(owner || self) && (
        <Button
          variant="ghost"
          size="icon"
          title={self ? "Quitter l’entreprise" : "Retirer"}
          aria-label={self ? "Quitter l’entreprise" : `Retirer ${name}`}
          onClick={onRemove}
        >
          {self ? <LogOut /> : <Trash2 className="text-destructive" />}
        </Button>
      )}
    </li>
  );
};

const Team = ({ company }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [confirm, setConfirm] = useState(null);
  // Change après un ajout, pour vider le formulaire.
  const [added, setAdded] = useState(0);
  const owner = company.memberRole === "owner";
  const query = useQuery({
    queryKey: ["companies", "team", company.id],
    queryFn: () => fetchTeam(company.id),
    retry: false,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["companies"] });

  async function run(action, message) {
    try {
      await action();
      toast.success(message);
      await refresh();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }
  const askRemoval = (member, self) =>
    setConfirm({
      title: self ? `Quitter ${company.name} ?` : `Retirer ${member.full_name ?? member.email} ?`,
      text: self
        ? "Tu ne pourras plus gérer cette entreprise ni ses offres."
        : "Cette personne ne pourra plus gérer l’entreprise ni ses offres.",
      action: () =>
        void run(
          async () => {
            await removeTeamMember(company.id, member.user_id);
            if (self) navigate("/recruiter");
          },
          self ? "Tu as quitté l’entreprise." : "Membre retiré.",
        ),
    });

  // La fonction SQL n'a pas encore été installée (supabase/02_equipe_entreprise.sql).
  if (query.error?.code === "PGRST202")
    return <p className="empty-state">La gestion d’équipe n’est pas encore activée.</p>;
  return (
    <>
      <QueryState query={query}>
        {(members) => (
          <ul className="grid gap-3">
            {members.map((m) => {
              const self = m.user_id === user.id;
              return (
                <Member
                  key={m.user_id}
                  member={m}
                  self={self}
                  owner={owner}
                  onRole={(role) =>
                    void run(() => setMemberRole(company.id, m.user_id, role), "Rôle mis à jour.")
                  }
                  onRemove={() => askRemoval(m, self)}
                />
              );
            })}
          </ul>
        )}
      </QueryState>
      {owner && (
        <section className="mt-10 border-t border-border pt-8">
          <h2 className="text-lg font-extrabold">Ajouter un membre</h2>
          <p className="mt-1 mb-5 text-sm text-muted-foreground">
            La personne doit déjà avoir un compte Recruteur ou Entreprise sur ULB JOB.
          </p>
          <EntityForm
            key={added}
            id="member"
            fields={addFields}
            actions={[{ value: "add", label: "Ajouter" }]}
            onSubmit={async ({ email, role }) => {
              await addTeamMember(company.id, email, role);
              toast.success("Membre ajouté.");
              setAdded((n) => n + 1);
              await refresh();
            }}
          />
        </section>
      )}
      <p className="mt-8 text-xs text-muted-foreground">
        Un recruteur gère ses propres offres. Un gestionnaire gère aussi la fiche et toutes les
        offres de l’entreprise. Un propriétaire gère en plus l’équipe.
      </p>
      <ConfirmModal confirmation={confirm} close={() => setConfirm(null)} />
    </>
  );
};

export const TeamPage = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const companies = useMyCompanies(user.id);
  const company = companies.data?.find((c) => c.id === id);
  return (
    <Workspace eyebrow="ESPACE RECRUTEUR" title="Équipe" text={company?.name}>
      <Link to="/recruiter" className="section-link mb-7">
        <ChevronLeft />
        Espace recruteur
      </Link>
      <QueryState query={companies}>
        {() =>
          company ? (
            <Team company={company} />
          ) : (
            <p className="empty-state">Entreprise introuvable.</p>
          )
        }
      </QueryState>
    </Workspace>
  );
};
export default TeamPage;
