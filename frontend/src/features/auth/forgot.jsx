import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail } from "lucide-react";
//import { supabase } from "@/integrations/supabase/client";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { AuthLayout } from "../auth/auth-layout";
import { AuthSuccess } from "./auth-success";
import { authError } from "./auth-error";

export const ForgotPage = () => {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  async function submit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setSuccess(
        "Si cette adresse possède un compte, tu recevras un lien pour choisir un nouveau mot de passe.",
      );
    } catch (error) {
      setError(authError(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthLayout title="Mot de passe oublié" description="Retrouve l’accès à ton espace personnel.">
      {success ? (
        <AuthSuccess message={success} />
      ) : (
        <>
          <form className="grid gap-5" onSubmit={submit}>
            <label className="grid gap-2 text-sm font-semibold" htmlFor="email">
              Adresse email
              <Input
                id="email"
                className="h-11"
                type="email"
                autoComplete="email"
                value={email}
                required
                onChange={(e) => setEmail(e.target.value)}
                placeholder="toi@exemple.com"
              />
            </label>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button className="h-11" disabled={busy} type="submit">
              {busy ? "Un instant…" : "Envoyer le lien"}
              <Mail />
            </Button>
          </form>
          <p className="mt-7 text-center text-sm text-muted-foreground">
            Pas encore de compte ?{" "}
            <Link className="text-secondary font-semibold" to="/signin">
              S’inscrire
            </Link>
          </p>
        </>
      )}
    </AuthLayout>
  );
}

export default ForgotPage;