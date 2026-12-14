import { useState  } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
//import { supabase } from "@/integrations/supabase/client";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { AuthLayout } from "./auth-layout";
import { AuthSuccess } from "../auth/auth-success";
import { PasswordField } from "./password-field";
import { SocialSignin } from "./social-signin";
import { useAccountRedirect } from "./use-account-redirect";
import { authError } from "./auth-error";

// The requested signin file owns the existing signup (inscription) page.
export const SigninPage = () => {
  useAccountRedirect();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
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
      const result = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin },
      });
      if (result.error) throw result.error;
      if (!result.data.session)
        setSuccess("Vérifie ta boîte email pour confirmer ton compte avant de te connecter.");
      else await navigate({ to: "/account" });
    } catch (error) {
      setError(authError(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthLayout title="Créer mon compte" description="Ton prochain chapitre commence ici.">
      {success ? (
        <AuthSuccess message={success} />
      ) : (
        <>
          <SocialSignin busy={busy} setBusy={setBusy} setError={setError} />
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
            <Button className="h-11" disabled={busy} type="submit">
              {busy ? "Un instant…" : "Créer mon compte"}
              <ArrowRight />
            </Button>
          </form>
          <p className="mt-7 text-center text-sm text-muted-foreground">
            Déjà un compte ?{" "}
            <Link className="text-secondary font-semibold" to="/login">
              Se connecter
            </Link>
          </p>
        </>
      )}
    </AuthLayout>
  );
}
export default SigninPage;