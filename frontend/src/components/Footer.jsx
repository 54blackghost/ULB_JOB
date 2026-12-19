import React from 'react'
import { Link } from 'react-router-dom';
import { Brand } from './layout/Brand';
import { canAccessAdmin } from "../features/auth/roles";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../services/site";

export const Footer = () => {
  const settings = useSettings();
  const { role } = useAuth();
  return (
   
      <footer className="site-footer">
        <div className="page-width">
          <div className="footer-grid">
            <div>
              <Brand />
              <p className="mt-4 max-w-xs">
                Le talent africain mérite les meilleures opportunités. Emplois, stages et nouveaux
                horizons, au Cameroun et partout en Afrique.
              </p>
              <p className="mt-3">Offres et organismes de démonstration.</p>
            </div>
            <div>
              <h3>Explorer</h3>
              <div className="grid gap-1">
                <Link to="/jobs">Offres d’emploi</Link>
                <Link to="/stages">Stages</Link>
                <Link to="/freelance">Freelance</Link>
                <Link to="/career-advice">Conseils carrière</Link>
              </div>
            </div>
            <div>
              <h3>Opportunités</h3>
              <div className="grid gap-1">
                <Link to="/remote">Télétravail</Link>
                <Link to="/jobs?category=Bourses">
                  Bourses
                </Link>
                <Link to="/jobs?category=Formations">
                  Formations
                </Link>
                <Link to={settings.cv_builder_url}>Créer mon CV</Link>
              </div>
            </div>
            <div>
              <h3>Restons en contact</h3>
              <div className="grid gap-1">
                <Link to="/contact">Contact</Link>
                {settings.linkedin_url && (
                  <a href={settings.linkedin_url} target="_blank" rel="noopener noreferrer">
                    LinkedIn
                  </a>
                )}
                {settings.whatsapp_url && (
                  <a href={settings.whatsapp_url} target="_blank" rel="noopener noreferrer">
                    WhatsApp
                  </a>
                )}
                {canAccessAdmin(role) && <Link to="/admin">Administration</Link>}
              </div>
            </div>
          </div>
           <div className="footer-bottom">
            <span>© {new Date().getFullYear()} ULB JOB. Tous droits réservés.</span>
            <div className="flex flex-wrap gap-5">
              <Link to="/privacy">Politique de confidentialité</Link>
              <Link to="/terms">Conditions d’utilisation</Link>
              <span>Fait pour les talents africains.</span>
            </div>
          </div>
        </div>
      </footer>
  )
}
