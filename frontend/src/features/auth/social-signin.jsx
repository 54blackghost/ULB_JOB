import { useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/button";
import { GoogleMark } from "./google-mark";

export const SocialSignin = ({
  busy,
  setBusy,
  setError,
}) => {
  const navigate = useNavigate();
  async function social() {
    setError("");
    setBusy(true);
    try {
      if (result.error) throw result.error;
      if (!result.redirected) await navigate({ to: "/account" });
    } catch (error) {
      setError(error instanceof Error ? error.message : "La connexion a échoué.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="grid gap-3">
        <Button
          className="google-signin h-11"
          variant="outline"
          disabled={busy}
          onClick={() => void social("google")}
        >
          <GoogleMark />
          Continuer avec Google
        </Button>
       
      </div>
      <div className="my-6 flex items-center gap-4 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        ou avec ton email
        <span className="h-px flex-1 bg-border" />
      </div>
    </>
  );
}

export default SocialSignin;