import React from 'react'
import { Link } from 'react-router-dom';
import { Brand } from './layout/Brand';
import { safeExternalUrl, useData } from "../assets/data";

export const Footer = () => {
  const { data } = useData();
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
                <Link to="/jobs" search={{ category: "Bourses" }}>
                  Bourses
                </Link>
                <Link to="/jobs" search={{ category: "Formations" }}>
                  Formations
                </Link>
                <Link to="/create-cv">Créer mon CV</Link>
              </div>
            </div>
            <div>
              <h3>Restons en contact</h3>
              <div className="grid gap-1">
                <Link to="/contact" aria-label="Contact">
                  Contact
                </Link>
                {safeExternalUrl(data.settings.linkedin) && (
                                  <a href={data.settings.linkedin} target="_blank" rel="noopener noreferrer">
                                    LinkedIn
                                  </a>
                )}
                {safeExternalUrl(data.settings.whatsapp) && (
                    <a href={data.settings.whatsapp} target="_blank" rel="noopener noreferrer">
                    WhatsApp
                    </a>
                )}
                <Link to="/admin" aria-label="Administration démo">
                  Administration démo
                </Link>
              </div>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} ULB JOB. Tous droits réservés.</span>
            <div className="flex flex-wrap gap-5">
              <Link to="/privacy" aria-label="Politique de confidentialité">
                Politique de confidentialité
              </Link>
              <Link to="/terms" aria-label="Conditions d’utilisation">
                Conditions d’utilisation
              </Link>
              <span>Fait pour les talents africains.</span>
            </div>
          </div>
        </div>
      </footer>
  )
}
