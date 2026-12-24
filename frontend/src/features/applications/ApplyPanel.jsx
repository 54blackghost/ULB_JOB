import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Bookmark, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../../components/ui/button";
import { useAuth } from "../../context/AuthContext";
import { applicationLabels, apply, fetchMyApplication } from "../../services/applications";
import { errorMessage } from "../../services/errors";
import { isJobSaved, setJobSaved } from "../../services/jobs";
import { changeCv, fetchFullProfile } from "../../services/profile";
import { effectiveStatus, safeExternalUrl } from "../jobs/store";
import { EntityForm } from "../profile/EntityForm";
import { CvButton, FilePicker } from "../profile/files";

const letterField = [
  {
    name: "cover_letter",
    label: "Message au recruteur (facultatif)",
    type: "textarea",
    rows: 6,
    maxLength: 5000,
  },
];

export const SaveButton = ({ jobId }) => {
  const { user } = useAuth();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const saved = useQuery({
    queryKey: ["saved", user?.id, jobId],
    queryFn: () => isJobSaved(user.id, jobId),
    enabled: !!user,
  });
  if (!user)
    return (
      <Button asChild variant="outline" className="w-full">
        <Link to="/login" state={{ from: location.pathname }}>
          <Bookmark />
          Enregistrer l’offre
        </Link>
      </Button>
    );
  async function toggle() {
    setBusy(true);
    try {
      await setJobSaved(user.id, jobId, !saved.data);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["saved"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      ]);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Button
      variant="outline"
      className="w-full"
      aria-pressed={!!saved.data}
      disabled={busy || saved.isPending}
      onClick={() => void toggle()}
    >
      <Bookmark className={saved.data ? "fill-primary text-primary" : ""} />
      {saved.data ? "Offre enregistrée" : "Enregistrer l’offre"}
    </Button>
  );
};

const ApplyForm = ({ job, user, close }) => {
  const queryClient = useQueryClient();
  const profile = useQuery({
    queryKey: ["profile", user.id, "full"],
    queryFn: () => fetchFullProfile(user.id),
  });
  if (profile.isPending) return <p role="status">Chargement…</p>;
  if (profile.isError || !profile.data.contact)
    return <p role="alert">Ton profil n’a pas pu être chargé. Recharge la page.</p>;
  const cvPath = profile.data.contact.cv_path;
  return (
    <div>
      <p className="form-label">Ton CV</p>
      <div className="mb-6 flex flex-wrap items-start gap-3">
        {cvPath && <CvButton path={cvPath} />}
        <FilePicker
          bucket="cvs"
          label="CV"
          current={cvPath}
          onChange={async (file) => {
            await changeCv(user.id, file, cvPath);
            await queryClient.invalidateQueries({ queryKey: ["profile", user.id] });
          }}
        />
      </div>
      <EntityForm
        id="apply"
        fields={letterField}
        actions={[{ value: "send", label: "Envoyer ma candidature" }]}
        validate={() => (cvPath ? "" : "Ajoute ton CV avant d’envoyer ta candidature.")}
        onCancel={close}
        onSubmit={async (values) => {
          await apply(user.id, job.id, { ...values, cv_path: cvPath });
          await Promise.all([
            queryClient.invalidateQueries({ queryKey: ["applications"] }),
            queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
          ]);
          toast.success("Candidature envoyée.");
        }}
      />
      <p className="mt-4 text-xs text-muted-foreground">
        Le recruteur verra ton profil, ton CV, ton email et ton téléphone.
      </p>
    </div>
  );
};

/** Bouton ou formulaire de candidature, selon l'offre et le visiteur. */
export const ApplyPanel = ({ job }) => {
  const { user, role, ready } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const mine = useQuery({
    queryKey: ["applications", "mine", user?.id, job.id],
    queryFn: () => fetchMyApplication(user.id, job.id),
    enabled: !!user,
  });

  if (mine.data)
    return (
      <div role="status" className="rounded-lg bg-muted p-4 text-sm">
        <strong>Tu as postulé à cette offre.</strong>
        <p className="mt-1">Statut : {applicationLabels[mine.data.status]}</p>
        <Link className="mt-3 inline-block underline" to="/account/applications">
          Suivre mes candidatures
        </Link>
      </div>
    );

  const status = effectiveStatus(job);
  if (status !== "published")
    return (
      <Button className="h-12 w-full" disabled>
        {status === "expired" ? "OFFRE EXPIRÉE" : "CANDIDATURES FERMÉES"}
      </Button>
    );

  const external = safeExternalUrl(job.applicationUrl);
  if (job.applyInstructions)
    return (
      <div className="rounded-lg bg-muted p-4 text-sm">
        <h3 className="mb-2 font-extrabold">Comment postuler</h3>
        <p className="break-words whitespace-pre-line">{job.applyInstructions}</p>
        {external && (
          <Button className="mt-4 h-11 w-full" asChild>
            <a href={external} target="_blank" rel="noopener noreferrer">
              Ouvrir le lien de candidature
              <ArrowUpRight />
            </a>
          </Button>
        )}
        <p className="mt-3 text-xs text-muted-foreground">
          Cette offre ne se postule pas sur ULB JOB : suis les instructions du recruteur.
        </p>
      </div>
    );
  if (external)
    return (
      <>
        <Button className="h-12 w-full" asChild>
          <a href={external} target="_blank" rel="noopener noreferrer">
            POSTULER MAINTENANT
            <ArrowUpRight />
          </a>
        </Button>
        <p className="mt-3 text-xs text-muted-foreground">
          La candidature s’effectue sur le site du recruteur.
        </p>
      </>
    );

  if (!user)
    return (
      <Button className="h-12 w-full" asChild>
        <Link to="/login" state={{ from: location.pathname }}>
          SE CONNECTER POUR POSTULER
        </Link>
      </Button>
    );
  if (ready && role !== "candidate")
    return (
      <p className="rounded-lg bg-muted p-4 text-sm">
        Seuls les comptes candidats peuvent postuler.{" "}
        <Link className="underline" to="/account">
          Voir mon type de compte
        </Link>
      </p>
    );
  if (open) return <ApplyForm job={job} user={user} close={() => setOpen(false)} />;
  return (
    <Button className="h-12 w-full" disabled={!ready || mine.isPending} onClick={() => setOpen(true)}>
      <Send />
      POSTULER MAINTENANT
    </Button>
  );
};
