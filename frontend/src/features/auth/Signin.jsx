import { useState  } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { supabase } from "../../lib/supabase-client";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { AuthLayout } from "./auth-layout";
import { AuthSuccess } from "../auth/auth-success";
import { PasswordField } from "./password-field";
import { SocialSignin } from "./social-signin";
import { useAccountRedirect } from "./use-account-redirect";
import { authError } from "./auth-error";
import { accountTypes } from "./roles";

// The requested signin file owns the existing signup (inscription) page.
export const SigninPage = () => {
  useAccountRedirect();
  const [role, setRole] = useState("candidate");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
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
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/account`,
          // La base n’accepte que candidat, recruteur ou entreprise.
          data: { role, first_name: firstName.trim(), last_name: lastName.trim() },
        },
      });
      if (result.error) throw result.error;
      if (!result.data.session)
        setSuccess("Vérifie ta boîte email pour confirmer ton compte avant de te connecter.");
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
          <SocialSignin />
          <form className="grid gap-5" onSubmit={submit}>
            <fieldset>
              <legend className="mb-2 text-sm font-semibold">Je suis</legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {accountTypes.map((type) => (
                  <label
                    key={type.value}
                    className="cursor-pointer rounded-md border border-input p-3 text-sm has-checked:border-primary has-checked:bg-accent"
                  >
                    <span className="flex items-center gap-2 font-semibold">
                      <input
                        type="radio"
                        name="role"
                        className="accent-primary"
                        value={type.value}
                        checked={role === type.value}
                        onChange={() => setRole(type.value)}
                      />
                      {type.label}
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">{type.text}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="grid gap-2 text-sm font-semibold" htmlFor="first-name">
                Prénom
                <Input
                  id="first-name"
                  className="h-11"
                  autoComplete="given-name"
                  maxLength={80}
                  value={firstName}
                  required
                  onChange={(e) => setFirstName(e.target.value)}
                />
              </label>
              <label className="grid gap-2 text-sm font-semibold" htmlFor="last-name">
                Nom
                <Input
                  id="last-name"
                  className="h-11"
                  autoComplete="family-name"
                  maxLength={80}
                  value={lastName}
                  required
                  onChange={(e) => setLastName(e.target.value)}
                />
              </label>
            </div>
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