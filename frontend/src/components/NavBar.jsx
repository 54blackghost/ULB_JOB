import  { useState } from 'react'
import { useData } from '../assets/data';
import { Link } from 'react-router-dom';
import { Brand } from '../components/layout/Brand';
import { Button } from '../components/ui/button';
import { FileText, ArrowUpRight, Menu, X } from 'lucide-react';
import { useAccount } from "../features/auth/session";


export const NavBar = () => {
   const [open, setOpen] = useState(false);
   const {user, role, ready} = useAccount();
  const { data } = useData();
  const nav = (
    <>
      <Link to="/" aria-label="ULB JOB — Accueil">
        Accueil
      </Link>
      <Link to="/jobs" aria-label="Offres d’emploi">
        Offres d’emploi
      </Link>
      <Link to="/stages" aria-label="Stages">
        Stages
      </Link>
      <Link to="/freelance" aria-label="Freelance">
        Freelance
      </Link>
      <Link to="/career-advice" aria-label="Conseils carrière">
        Conseils carrière
      </Link>
    </>
  );
  return (
    <>
      <header className="site-header">
        <div className="page-width header-inner">
          <Brand />
          <nav className="nav-links" aria-label="Navigation principale">
            {nav}
          </nav>
          <div className="flex items-center gap-2">
           
            <Button asChild className="hidden sm:inline-flex h-10 text-xs">
              <Link to="https://cv.soft-altsoft.com/" aria-label="Créer mon CV">
                <FileText />
                Créer mon CV
                <ArrowUpRight />
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
              onClick={() => setOpen(!open)}
            >
              {open ? <X /> : <Menu />}
            </Button>          
          </div>
        </div>
      </header>
      {open && (
        <nav className="mobile-nav" aria-label="Navigation mobile" onClick={() => setOpen(false)}>
          {nav}
          <Link to="/pricing">Tarifs</Link>
          <Link to="/subscription">Abonnement</Link>
          <Link to="https://cv.soft-altsoft.com/" aria-label="Créer mon CV">
            Créer mon CV
          </Link>
          
        </nav>
      )}
      
      
      
    </>
  );
}
