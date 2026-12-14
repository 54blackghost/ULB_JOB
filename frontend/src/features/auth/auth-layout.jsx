import { Link } from "react-router-dom";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Brand } from "../../components/layout/Brand";

export const AuthLayout = ({
  title,
  description,
  children,
}) => {
  return (
    <div className="min-h-screen bg-background">
      <header className="page-width flex items-center justify-between py-6">
        <Brand />
        <Button variant="ghost" asChild>
          <Link to="/">
            Retour au site <ArrowRight />
          </Link>
        </Button>
      </header>
      <main className="mx-auto w-full max-w-md px-6 py-10 sm:py-14">
        <div className="mb-7 flex size-12 items-center justify-center rounded-md bg-secondary/10 text-secondary">
          <LockKeyhole />
        </div>
        <p className="eyebrow mb-3">MON ESPACE ULB JOB</p>
        <h1 className="text-3xl font-extrabold">{title}</h1>
        <p className="mt-3 mb-8 text-muted-foreground">{description}</p>
        {children}
        <p className="mt-8 text-center text-xs text-muted-foreground">
          <Link to="/terms">Conditions d’utilisation</Link> ·{" "}
          <Link to="/privacy">Confidentialité</Link>
        </p>
      </main>
    </div>
  );
}

export default AuthLayout;