import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../../components/ui/button";
import { useAuth } from "../../context/AuthContext";
import { sendReport } from "../../services/reports";
import { EntityForm } from "../profile/EntityForm";

const reasons = [
  "Arnaque ou demande d’argent",
  "Informations fausses",
  "Contenu inapproprié ou discriminatoire",
  "Usurpation d’identité",
  "Autre",
];
const fields = [
  {
    name: "reason",
    label: "Motif",
    options: Object.fromEntries(reasons.map((r) => [r, r])),
    required: true,
    empty: "Choisir…",
  },
  { name: "details", label: "Précisions (facultatif)", type: "textarea", maxLength: 3000 },
];

/** type : job, company ou profile. */
export const ReportButton = ({ type, id }) => {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  if (!user)
    return (
      <Button asChild variant="ghost" size="sm">
        <Link to="/login" state={{ from: pathname }}>
          <Flag />
          Signaler
        </Link>
      </Button>
    );
  if (!open)
    return (
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
        <Flag />
        Signaler
      </Button>
    );
  return (
    <div className="rounded-lg bg-muted p-5">
      <h2 className="mb-4 font-extrabold">Signaler à l’administration</h2>
      <EntityForm
        id="report"
        fields={fields}
        actions={[{ value: "send", label: "Envoyer" }]}
        onCancel={() => setOpen(false)}
        onSubmit={async (values) => {
          await sendReport(type, id, values);
          setOpen(false);
          toast.success("Signalement envoyé. Merci de ton aide.");
        }}
      />
    </div>
  );
};
