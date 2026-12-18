import { useState } from "react";         
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { AuthLayout } from "./auth-layout";
import { PasswordField } from "./password-field";
import { SocialSignin } from "./social-signin";
import { useAccountRedirect } from "./use-account-redirect";
import { authError } from "./auth-error";
import { useAuth } from "../../context/AuthContext";



export const LoginPage = () => {
  useAccountRedirect();
  const navigate = useNavigate();
  const { user, signInWithGoogle, signOut } = useAuth();
  

  return (
    <AuthLayout
      title="Heureux de te retrouver."
      description="Tes opportunités, ton compte, ton avenir."
    >
      <SocialSignin onClick={signInWithGoogle} />
      <form className="grid gap-5" >
        <label className="grid gap-2 text-sm font-semibold" htmlFor="email">
          Adresse email
          <Input
            id="email"
            className="h-11"
            type="email"
            autoComplete="email"
            value
            required
            placeholder="toi@exemple.com"
          />
        </label>
        <PasswordField value onChange />
        <Link className="text-sm text-secondary justify-self-end" to="/forgot-password">
          Mot de passe oublié ?
        </Link>
        <Button className="h-11" disabled type="submit" >
           Se connecter
          <ArrowRight />
        </Button>
      </form>
      <p className="mt-7 text-center text-sm text-muted-foreground">
        Pas encore de compte ?{" "}
        <Link className="text-secondary font-semibold" to="/signin">
          S’inscrire
        </Link>
      </p>
    </AuthLayout>
  );
}
export default LoginPage;

