import { useEffect } from "react";
import { z } from "zod";
import { Trash2 } from "lucide-react";
import { Button } from "../../components/ui/button";
import {} from "../../features/jobs/store";

/** @typedef {{ title: string, text: string, action: () => void }} Confirmation */

/**
 * @param {{ confirmation: Confirmation | null, close: () => void }} props
 */
export const ConfirmModal = ({ confirmation, close }) => {
  useEffect(() => {
    if (!confirmation) return;
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [confirmation, close]);
  if (!confirmation) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-navy/60 flex items-center justify-center p-5"
      onClick={close}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-description"
        className="bg-background rounded-lg p-6 max-w-md w-full shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-title" className="text-lg font-extrabold">
          {confirmation.title}
        </h2>
        <p id="confirm-description" className="text-sm text-muted-foreground mt-3 leading-relaxed">
          {confirmation.text}
        </p>
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="outline" autoFocus onClick={close}>
            Annuler
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              confirmation.action();
              close();
            }}
          >
            <Trash2 />
            Confirmer
          </Button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmModal;
