import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, FileText, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmModal } from "../../components/admin/confirm-modal";
import { QueryState, Workspace } from "../../components/layout/Workspace";
import { Button } from "../../components/ui/button";
import { useAuth } from "../../context/AuthContext";
import { price, useBilling, useProducts } from "../../services/billing";
import { errorMessage } from "../../services/errors";
import { fetchFullProfile } from "../../services/profile";
import { createResume, deleteResume, fetchResumes } from "../../services/resumes";
import { PayButton } from "../billing/PayButton";
import { displayDate } from "../jobs/store";
import { fromProfile } from "./content";

const CreateCv = ({ plan }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);

  async function create() {
    setBusy(true);
    try {
      const profile = await fetchFullProfile(user.id);
      const title = `CV du ${new Date().toLocaleDateString("fr-FR")}`;
      const id = await createResume(title, fromProfile(profile, user.email));
      for (const key of ["billing", "resumes"])
        void queryClient.invalidateQueries({ queryKey: [key] });
      navigate(`/account/cv/${id}`);
    } catch (e) {
      toast.error(errorMessage(e));
      setBusy(false);
    }
  }
  return (
    <div className="rounded-lg bg-muted p-6">
      <h2 className="font-extrabold">
        {plan === "pro" ? "Créer un CV, inclus dans ta formule Pro" : "Ton CV est payé : crée-le maintenant"}
      </h2>
      <p className="mt-2 mb-5 text-sm text-muted-foreground">
        Il sera rempli avec les informations de ton profil. Tu pourras tout modifier ensuite.
      </p>
      <Button disabled={busy} onClick={() => void create()}>
        <Plus />
        {busy ? "Création…" : "Créer mon CV"}
      </Button>
    </div>
  );
};

const BuyCv = () => {
  const products = useProducts();
  return (
    <QueryState query={products}>
      {({ cv }) => (
        <div className="rounded-lg bg-muted p-6">
          <h2 className="font-extrabold">
            Créer un CV{cv && ` : ${price(cv.amount, cv.currency)}`}
          </h2>
          <ul className="mt-3 mb-5 grid list-disc gap-1 pl-5 text-sm text-muted-foreground">
            <li>Rempli automatiquement avec ton profil</li>
            <li>Modifiable et téléchargeable en PDF autant de fois que tu veux</li>
            <li>Utilisable en un clic pour tes candidatures</li>
          </ul>
          <div className="flex flex-wrap items-center gap-4">
            <PayButton product="cv">Payer et créer mon CV</PayButton>
            <Link className="text-sm underline" to="/pricing">
              Inclus dans la formule Pro
            </Link>
          </div>
        </div>
      )}
    </QueryState>
  );
};

export const CvListPage = () => {
  const { user, role } = useAuth();
  const queryClient = useQueryClient();
  const billing = useBilling();
  const resumes = useQuery({
    queryKey: ["resumes", "mine", user.id],
    queryFn: () => fetchResumes(user.id),
  });
  const [confirm, setConfirm] = useState(null);

  async function remove(id) {
    try {
      await deleteResume(id);
      await queryClient.invalidateQueries({ queryKey: ["resumes"] });
      toast.success("CV supprimé.");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <Workspace title="Mes CV" text="Un CV professionnel à partir de ton profil, prêt à envoyer.">
      <Link to="/account" className="section-link mb-7">
        <ChevronLeft />
        Mon compte
      </Link>
      <QueryState query={billing}>
        {({ plan, cv_credits }) =>
          plan === "pro" || cv_credits > 0 ? (
            <CreateCv plan={plan} />
          ) : role === "candidate" ? (
            <BuyCv />
          ) : (
            <p className="rounded-lg bg-muted p-6 text-sm">
              La création de CV est réservée aux comptes candidats.{" "}
              <Link className="underline" to="/account">
                Voir mon type de compte
              </Link>
            </p>
          )
        }
      </QueryState>
      <h2 className="mt-10 mb-4 font-extrabold">CV enregistrés</h2>
      <QueryState query={resumes}>
        {(list) =>
          list.length ? (
            <ul className="grid gap-3">
              {list.map((r) => (
                <li
                  key={r.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border p-4 text-sm"
                >
                  <Link className="flex min-w-0 items-center gap-3" to={`/account/cv/${r.id}`}>
                    <FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                    <span className="min-w-0">
                      <strong className="block break-words hover:underline">{r.title}</strong>
                      <span className="text-xs text-muted-foreground">
                        Modifié le {displayDate(r.updated_at)}
                      </span>
                    </span>
                  </Link>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Supprimer ${r.title}`}
                    onClick={() =>
                      setConfirm({
                        title: "Supprimer ce CV ?",
                        text: "La suppression est définitive. Créer un autre CV demandera un nouveau paiement, sauf avec la formule Pro.",
                        action: () => void remove(r.id),
                      })
                    }
                  >
                    <Trash2 className="text-destructive" />
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Aucun CV pour le moment.</p>
          )
        }
      </QueryState>
    </Workspace>
  );
};
export default CvListPage;
