import { Link } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { Button } from "../../components/ui/button";

export const AuthSuccess = ({
  message,
  accountLink = false,
}) => {
  return (
    <div role="status" className="space-y-5 border-l-4 border-secondary bg-muted p-5">
      <CheckCircle2 className="text-secondary" />
      <p>{message}</p>
      <Button asChild variant="outline">
        <Link to="/login">Retour à la connexion</Link>
      </Button>
      {accountLink && (
        <Button asChild>
          <Link to="/account">Mon compte</Link>
        </Button>
      )}
    </div>
  );
}
export default AuthSuccess;