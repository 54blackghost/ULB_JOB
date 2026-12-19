import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { supabase } from "../../lib/supabase-client";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { AuthLayout } from "./auth-layout";
import { PasswordField } from "./password-field";
import { SocialSignin } from "./social-signin";
import { useAccountRedirect } from "./use-account-redirect";
import { authError } from "./auth-error";

export const LoginPage = () => {
  useAccountRedirect(); // redirige dès que la session est ouverte
  const { state } = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
    } catch (e) {
      setError(authError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Heureux de te retrouver."
      description="Tes opportunités, ton compte, ton avenir."
    >
      <SocialSignin />
      <form className="grid gap-5" onSubmit={submit}>
        <label className="grid gap-2 text-sm font-semibold" htmlFor="email">
          Adresse email
          <Input
            id="email"
            className="h-11"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="toi@exemple.com"
          />
        </label>
        <PasswordField value={password} onChange={setPassword} />
        <Link className="text-sm text-secondary justify-self-end" to="/forgot-password">
          Mot de passe oublié ?
        </Link>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button className="h-11" disabled={busy} type="submit">
          {busy ? "Un instant…" : "Se connecter"}
          <ArrowRight />
        </Button>
      </form>
      <p className="mt-7 text-center text-sm text-muted-foreground">
        Pas encore de compte ?{" "}
        <Link className="text-secondary font-semibold" to="/signin" state={state}>
          S’inscrire
        </Link>
      </p>
    </AuthLayout>
  );
};
export default LoginPage;
