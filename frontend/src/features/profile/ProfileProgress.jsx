import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { progressLabel, suggestions } from "./progress";

const Meter = ({ id, label, value, children }) => (
  <div>
    <div className="mb-2 flex items-baseline justify-between gap-3">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <strong className="text-2xl">{value} %</strong>
    </div>
    <progress id={id} className="h-2 w-full" value={value} max={100} />
    <p className="mt-2 text-xs text-muted-foreground">{children}</p>
  </div>
);

/** Compteur vendeur : complétude, visibilité et prochaines étapes. */
export const ProfileProgress = ({ dashboard }) => {
  const next = suggestions(dashboard.completion_details);
  return (
    <section>
      <div className="grid gap-8 sm:grid-cols-2">
        <Meter id="completion" label="Profil complété" value={dashboard.completion}>
          {progressLabel(dashboard.completion)}
        </Meter>
        <Meter id="visibility" label="Visibilité professionnelle" value={dashboard.visibility}>
          Score indicatif selon la qualité et l’activité de ton profil. Il ne garantit pas une
          embauche.
        </Meter>
      </div>
      {next.length > 0 && (
        <div className="mt-8">
          <h2 className="font-extrabold">Tes prochaines étapes</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {next.slice(0, 4).map((s) => (
              <li key={s.key}>
                <Link
                  to={`/account/profile#${s.anchor}`}
                  className="flex items-center gap-3 rounded-lg border border-border p-4 text-sm font-semibold transition-colors hover:bg-accent"
                >
                  <span className="tag tag-featured">+{s.points}</span>
                  <span className="flex-1">{s.label}</span>
                  <ArrowRight size={16} aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};
