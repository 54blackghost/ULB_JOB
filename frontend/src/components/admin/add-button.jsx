import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { Button } from "../../components/ui/button";
import {} from "../../features/jobs/store";

export const AddButton = () => {
  return (
    <Button asChild>
      <Link to="/admin/jobs/new">
        <Plus />
        Ajouter une offre
      </Link>
    </Button>
  );
}

export default AddButton;