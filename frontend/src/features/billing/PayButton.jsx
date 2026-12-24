import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "../../components/ui/button";
import { useAuth } from "../../context/AuthContext";
import { startCheckout } from "../../services/billing";
import { errorMessage } from "../../services/errors";

/** Ouvre la page de paiement du prestataire. Un visiteur est d'abord invité à se connecter. */
export const PayButton = ({ product, children, ...props }) => {
  const { user, ready } = useAuth();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  if (ready && !user)
    return (
      <Button asChild {...props}>
        <Link to="/login" state={{ from: pathname + search }}>
          {children}
        </Link>
      </Button>
    );

  async function pay() {
    setBusy(true);
    try {
      const url = await startCheckout(product);
      if (url.startsWith("/")) navigate(url);
      else window.location.assign(url);
    } catch (e) {
      toast.error(errorMessage(e));
      setBusy(false);
    }
  }
  return (
    <Button {...props} disabled={busy || !ready} onClick={() => void pay()}>
      {busy ? "Ouverture du paiement…" : children}
    </Button>
  );
};
