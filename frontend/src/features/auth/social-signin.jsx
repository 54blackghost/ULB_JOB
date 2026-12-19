import { useState } from "react";
import { Button } from "../../components/ui/button";
import { GoogleMark } from "./google-mark";
import { authError } from "./auth-error";
import { useAuth } from "../../context/AuthContext";

export const SocialSignin = () => {
  const { signInWithGoogle } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    setError("");
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (e) {
      setError(authError(e));
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="google-signin h-11 w-full"
        disabled={busy}
        onClick={() => void start()}
      >
        <GoogleMark />
        Continuer avec Google
      </Button>
      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="my-6 flex items-center gap-4 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        ou avec ton email
        <span className="h-px flex-1 bg-border" />
      </div>
    </>
  );
};

export default SocialSignin;
