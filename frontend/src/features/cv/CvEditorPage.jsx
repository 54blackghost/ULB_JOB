import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, Download, Save, Send } from "lucide-react";
import { toast } from "sonner";
import { ConfirmModal } from "../../components/admin/confirm-modal";
import { QueryState, Workspace } from "../../components/layout/Workspace";
import { Button } from "../../components/ui/button";
import { useAuth } from "../../context/AuthContext";
import { errorMessage } from "../../services/errors";
import { changeCv, fetchFullProfile } from "../../services/profile";
import { fetchResume, saveResume } from "../../services/resumes";
import { CvFields } from "./CvFields";
import { CvPreview } from "./CvPreview";

// La bibliothèque PDF n'est chargée qu'au premier clic.
const loadPdf = () => import("./pdf");

const Editor = ({ resume }) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(resume.title);
  const [cv, setCv] = useState(resume.content);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null);

  // Le navigateur prévient avant de fermer une page non enregistrée.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const edit = (setter) => (value) => {
    setter(value);
    setDirty(true);
  };

  async function run(action, message) {
    setBusy(true);
    try {
      await action();
      if (message) toast.success(message);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const save = async () => {
    await saveResume(resume.id, { title: title.trim() || "Mon CV", content: cv });
    setDirty(false);
    await queryClient.invalidateQueries({ queryKey: ["resumes", "mine"] });
  };
  const download = async () => {
    (await loadPdf()).downloadPdf(cv);
    if (dirty) await save();
  };

  // Le CV du profil est celui qui part avec les candidatures.
  const attach = async (currentPath) => {
    const { pdfFile } = await loadPdf();
    if (dirty) await save();
    await changeCv(user.id, pdfFile(cv), currentPath);
    await queryClient.invalidateQueries({ queryKey: ["profile", user.id] });
  };
  const askToAttach = async () => {
    const done = "Ce CV sera joint à tes prochaines candidatures.";
    const path = (await fetchFullProfile(user.id)).contact?.cv_path;
    if (!path) {
      await attach();
      toast.success(done);
      return;
    }
    setConfirm({
      title: "Remplacer le CV de ton profil ?",
      text: "Le fichier actuel sera remplacé. Les candidatures déjà envoyées gardent le leur.",
      action: () => void run(() => attach(path), done),
    });
  };

  return (
    <>
      <div className="mb-8 flex flex-wrap items-end gap-3">
        <div className="min-w-0 grow sm:max-w-xs">
          <label className="form-label" htmlFor="cv-title">
            Nom du CV (visible par toi seul)
          </label>
          <input
            id="cv-title"
            className="field"
            maxLength={120}
            value={title}
            onChange={(e) => edit(setTitle)(e.target.value)}
          />
        </div>
        <Button disabled={busy || !dirty} onClick={() => void run(save, "CV enregistré.")}>
          <Save />
          {dirty ? "Enregistrer" : "Enregistré"}
        </Button>
        <Button variant="outline" disabled={busy} onClick={() => void run(download)}>
          <Download />
          Télécharger en PDF
        </Button>
        <Button variant="outline" disabled={busy} onClick={() => void run(askToAttach)}>
          <Send />
          Utiliser pour postuler
        </Button>
      </div>
      <div className="grid items-start gap-8 lg:grid-cols-2">
        <div className="min-w-0">
          <CvFields cv={cv} onChange={edit(setCv)} />
        </div>
        <div className="min-w-0 lg:sticky lg:top-6">
          <h2 className="mb-4 font-extrabold">Aperçu</h2>
          <CvPreview cv={cv} />
        </div>
      </div>
      <ConfirmModal confirmation={confirm} close={() => setConfirm(null)} />
    </>
  );
};

export const CvEditorPage = () => {
  const { id } = useParams();
  const query = useQuery({
    queryKey: ["resumes", "detail", id],
    queryFn: () => fetchResume(id),
    // Ne jamais remplir l'éditeur avec une ancienne version.
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  return (
    <Workspace title="Mon CV" text="Modifie les informations : l’aperçu se met à jour en direct.">
      <Link to="/account/cv" className="section-link mb-7">
        <ChevronLeft />
        Mes CV
      </Link>
      <QueryState query={query}>
        {(resume) =>
          resume ? (
            <Editor key={resume.id} resume={resume} />
          ) : (
            <p className="empty-state">CV introuvable.</p>
          )
        }
      </QueryState>
    </Workspace>
  );
};
export default CvEditorPage;
