import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { Brand } from "../layout/Brand";
import { useAuth } from "../../context/AuthContext";


const items = [
  { label: "Accueil", to: "/" },
  { label: "Conseils carrière", to: "/career-advice" },
  { label: "Contact", to: "/contact" },
];

export const Navbar = () => {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const linkCls = "text-sm font-medium text-muted-foreground transition-colors hover:text-navy";

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-20 lg:px-8" aria-label="Navigation principale">
        <Brand />
        <ul className="hidden items-center gap-7 lg:flex">
          {items.map((i) => (
            <li key={i.label}>
              <Link to={i.to}  className={linkCls}>
                {i.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="hidden items-center gap-3 lg:flex">
          <Link to={user ? "/account" : "/login"} className="rounded-full px-4 py-2 text-sm font-semibold text-navy transition-colors hover:bg-muted">
            {user ? "Mon compte" : "Connexion"}
          </Link>
          <Link to="/homepage" className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-soft transition-transform hover:-translate-y-0.5">
            Découvrir les offres
          </Link>
        </div>
        <button
          type="button"
          className="grid size-10 place-items-center rounded-full text-navy hover:bg-muted lg:hidden"
          aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </nav>
      {open && (
        <div className="border-t border-border bg-background px-4 pb-6 pt-2 lg:hidden">
          <ul className="flex flex-col">
            {items.map((i) => (
              <li key={i.label}>
                <Link
                  to={i.to}
                  
                  onClick={() => setOpen(false)}
                  className="block rounded-xl px-3 py-3 text-base font-medium text-navy hover:bg-muted"
                >
                  {i.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 grid gap-3">
            <Link to={user ? "/account" : "/login"} onClick={() => setOpen(false)} className="rounded-full border border-border py-3 text-center font-semibold text-navy">
              {user ? "Mon compte" : "Connexion"}
            </Link>
            <Link to="/jobs" onClick={() => setOpen(false)} className="rounded-full bg-primary py-3 text-center font-semibold text-primary-foreground">
              Découvrir les offres
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
export default Navbar;