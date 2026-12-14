import { useEffect, useState  } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
//import { supabase } from "@/integrations/supabase/client";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { AuthLayout } from "./auth-layout";
import { AuthSuccess } from "../auth/auth-success";
import { PasswordField } from "./password-field";
import { authError } from "./auth-error";

export const ResetPage = () => {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [recovery, setRecovery] = useState(false);
  useEffect(() => {
    setRecovery(new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery");
  }, []);
  async function submit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (password !== confirm) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }
    setBusy(true);
    try {
      if (!recovery)
        throw new Error("Ce lien est invalide. Demande un nouveau lien de récupération.");
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setSuccess("Ton mot de passe a été mis à jour.");
    } catch (error) {
      setError(authError(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthLayout title="Nouveau mot de passe" description="Retrouve l’accès à ton espace personnel.">
      {success ? (
        <AuthSuccess message={success} accountLink />
      ) : (
        <>
          <form className="grid gap-5" onSubmit={submit}>
            <PasswordField value={password} onChange={setPassword} newPassword />
            <label className="grid gap-2 text-sm font-semibold" htmlFor="confirm">
              Confirmer le mot de passe
              <Input
                id="confirm"
                className="h-11"
                type="password"
                autoComplete="new-password"
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </label>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button className="h-11" disabled={busy || !recovery} type="submit">
              {busy ? "Un instant…" : "Enregistrer le mot de passe"}
              <ArrowRight />
            </Button>
          </form>
          {!recovery && (
            <p role="alert" className="mt-4 text-sm text-destructive">
              Lien de récupération invalide.{" "}
              <Link to="/forgot-password" className="underline">
                Demander un nouveau lien
              </Link>
            </p>
          )}
          <p className="mt-7 text-center text-sm text-muted-foreground">
            Pas encore de compte ?{" "}
            <Link className="text-secondary font-semibold" to="/signup">
              S’inscrire
            </Link>
          </p>
        </>
      )}
    </AuthLayout>
  );
}