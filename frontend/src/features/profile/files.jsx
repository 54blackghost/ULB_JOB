import { useRef, useState } from "react";
import { FileText, Trash2, Upload, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../../components/ui/button";
import { errorMessage } from "../../services/errors";
import { fileRules } from "../../services/files";
import { cvLink } from "../../services/profile";

export const Avatar = ({ url, className = "size-24" }) => (
  <span
    className={`grid shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-background text-muted-foreground ${className}`}
  >
    {url ? (
      <img src={url} alt="" referrerPolicy="no-referrer" className="size-full object-cover" />
    ) : (
      <UserRound className="size-2/5" aria-hidden />
    )}
  </span>
);

export const CvButton = ({ path, children = "Consulter le CV" }) => {
  async function open() {
    // Ouvert avant l'attente, sinon le navigateur bloque la fenêtre.
    const tab = window.open("", "_blank");
    try {
      const url = await cvLink(path);
      if (tab) {
        tab.opener = null;
        tab.location.href = url;
      } else window.location.href = url;
    } catch (e) {
      tab?.close();
      console.error(e);
      toast.error("Le CV n’a pas pu être ouvert.");
    }
  }
  return (
    <Button variant="outline" onClick={() => void open()}>
      <FileText />
      {children}
    </Button>
  );
};

/** Boutons d'envoi et de suppression d'un fichier unique. onChange(null) supprime. */
export const FilePicker = ({ bucket, label, current, onChange }) => {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const rule = fileRules[bucket];

  async function change(file) {
    setBusy(true);
    try {
      await onChange(file);
      toast.success(file ? "Fichier enregistré." : "Fichier supprimé.");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        <input
          ref={input}
          className="sr-only"
          type="file"
          tabIndex={-1}
          aria-label={label}
          accept={[
            ...Object.keys(rule.types),
            ...Object.values(rule.types).map((ext) => `.${ext}`),
          ].join(",")}
          onChange={(e) => {
            const file = e.target.files[0];
            e.target.value = "";
            if (file) void change(file);
          }}
        />
        <Button variant="outline" disabled={busy} onClick={() => input.current.click()}>
          <Upload />
          {busy ? "Un instant…" : current ? "Remplacer" : "Choisir un fichier"}
        </Button>
        {current && (
          <Button variant="ghost" disabled={busy} onClick={() => void change(null)}>
            <Trash2 />
            Supprimer
          </Button>
        )}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{rule.label}</p>
    </div>
  );
};
