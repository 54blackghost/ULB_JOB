import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, BriefcaseBusiness, LogOut, Send, ShieldCheck, UserRound } from "lucide-react";
import { toast } from "sonner";
import { PublicLayout } from "../../components/layout/PublicLayout";
import { Button } from "../../components/ui/button";
import { useAuth } from "../../context/AuthContext";
import { fetchMyDashboard, fetchMyProfile, setMyAccountType } from "../../services/accounts";
import { PlanPanel } from "../billing/PlanPanel";
import { ProfileProgress } from "../profile/ProfileProgress";
import { CandidateOverview } from "./CandidateOverview";
import { accountTypes, canAccessAdmin, canRecruit, roleLabels } from "../auth/roles";

const AccountType = ({ role, userId }) => {
  const queryClient = useQueryClient();
  const [choice, setChoice] = useState(role);
  const change = useMutation({
    mutationFn: setMyAccountType,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["account", userId] });
      toast.success("Type de compte mis à jour.");
    },
    onError: () => toast.error("Le type de compte n’a pas pu être modifié."),
  });
  return (
    <section className="border-t border-border pt-8">
      <h2 className="font-extrabold">Type de compte</h2>
      <p className="mt-2 mb-4 text-sm text-muted-foreground">
        Choisis comment tu utilises ULB JOB. Tu peux changer à tout moment.
      </p>
      <div className="flex flex-wrap gap-3">
        <select
          className="field w-auto! max-w-full"
          aria-label="Type de compte"
          value={choice}
          onChange={(e) => setChoice(e.target.value)}
        >
          {accountTypes.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        <Button
          className="h-11"
          disabled={choice === role || change.isPending}
          onClick={() => change.mutate(choice)}
        >
          Enregistrer
        </Button>
      </div>
    </section>
  );
};

const Overview = ({ userId }) => {
  const query = useQuery({ queryKey: ["dashboard", userId], queryFn: fetchMyDashboard });
  if (query.isPending) return <div className="h-32 animate-pulse rounded-lg bg-muted" />;
  if (query.isError)
    return (
      <div role="alert" className="text-sm">
        <p className="mb-3">Ton tableau de bord n’a pas pu être chargé.</p>
        <Button variant="outline" onClick={() => void query.refetch()}>
          Réessayer
        </Button>
      </div>
    );
  const d = query.data;
  return (
    <div>
      <ProfileProgress dashboard={d} />
      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Compétences", d.skills_count, "/account/profile#competences"],
          ["Candidatures", d.applications_count, "/account/applications"],
          ["Vues du profil", d.views_count],
          ["Offres sauvegardées", d.saved_jobs_count, "/account/saved"],
        ].map(([label, count, to]) => (
          <div className="stat-card" key={label}>
            <p>
              {to ? (
                <Link className="underline" to={to}>
                  {label}
                </Link>
              ) : (
                label
              )}
            </p>
            <strong>{count}</strong>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AccountPage = () => {
  const { user, role, suspended, accountError, retryAccount, signOut } = useAuth();
  const profile = useQuery({
    queryKey: ["profile", user.id],
    queryFn: () => fetchMyProfile(user.id),
  });
  const name = profile.data?.first_name || profile.data?.professional_name;

  return (
    <PublicLayout>
      <section className="page-title">
        <div className="page-width">
          <div className="eyebrow mb-3 text-muted-foreground">MON ESPACE</div>
          <h1>{name ? `Bonjour ${name}` : "Mon compte"}</h1>
          <p className="break-words">
            {user.email}
            {role && ` · ${roleLabels[role]}`}
          </p>
        </div>
      </section>
      <div className="page-width section grid gap-9">
        {suspended && (
          <p role="alert" className="border-l-4 border-destructive bg-muted p-5 text-sm">
            Ton compte est suspendu.{" "}
            <Link className="underline" to="/contact">
              Contacte-nous
            </Link>{" "}
            pour en savoir plus.
          </p>
        )}
        {accountError && (
          <div role="alert" className="text-sm">
            <p className="mb-3">Ton type de compte n’a pas pu être chargé.</p>
            <Button variant="outline" onClick={() => void retryAccount()}>
              Réessayer
            </Button>
          </div>
        )}
        <Overview userId={user.id} />
        {role === "candidate" && (
          <>
            <PlanPanel userId={user.id} />
            <CandidateOverview userId={user.id} />
          </>
        )}
        {accountTypes.some((t) => t.value === role) && (
          <AccountType key={role} role={role} userId={user.id} />
        )}
        <div className="flex flex-wrap gap-3 border-t border-border pt-8">
          <Button asChild>
            <Link to="/account/profile">
              <UserRound />
              Compléter mon profil
            </Link>
          </Button>
          {role === "candidate" && (
            <Button asChild variant="outline">
              <Link to="/account/applications">
                <Send />
                Mes candidatures
              </Link>
            </Button>
          )}
          <Button asChild variant="outline">
            <Link to="/account/saved">
              <Bookmark />
              Offres enregistrées
            </Link>
          </Button>
          {canRecruit(role) && (
            <Button asChild variant="outline">
              <Link to="/recruiter">
                <BriefcaseBusiness />
                Espace recruteur
              </Link>
            </Button>
          )}
          {canAccessAdmin(role) && (
            <Button asChild variant="outline">
              <Link to="/admin">
                <ShieldCheck />
                Administration
              </Link>
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() =>
              void signOut().catch(() => toast.error("La déconnexion a échoué. Réessaie."))
            }
          >
            <LogOut />
            Se déconnecter
          </Button>
        </div>
      </div>
    </PublicLayout>
  );
};
export default AccountPage;
