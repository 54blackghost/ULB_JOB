import { Link } from "react-router-dom";
import { ClipboardPaste, Plus } from "lucide-react";
import { Button } from "../../components/ui/button";

export const AddButton = () => {
  return (
    <div className="flex flex-wrap gap-2">
      <Button asChild variant="outline">
        <Link to="/admin/jobs/import">
          <ClipboardPaste />
          Importer une annonce
        </Link>
      </Button>
      <Button asChild>
        <Link to="/admin/jobs/new">
          <Plus />
          Ajouter une offre
        </Link>
      </Button>
    </div>
  );
}

export default AddButton;