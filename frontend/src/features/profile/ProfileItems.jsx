import { languageLevels, period, skillLevels } from "./fields";

// Affichage d'un élément, partagé entre l'édition et la consultation du profil.

const Text = ({ children }) =>
  children ? <p className="mt-2 leading-relaxed whitespace-pre-line">{children}</p> : null;
const Meta = ({ parts }) => (
  <p className="mt-1 text-xs text-muted-foreground">{parts.filter(Boolean).join(" · ")}</p>
);

export const SkillItem = ({ item }) => (
  <>
    <strong>{item.name}</strong>
    <Meta
      parts={[
        skillLevels[item.level],
        item.years_experience !== null &&
          `${item.years_experience.toLocaleString("fr-FR")} an${item.years_experience >= 2 ? "s" : ""} d’expérience`,
      ]}
    />
    <Text>{item.achievements}</Text>
  </>
);

export const ExperienceItem = ({ item }) => (
  <>
    <strong>{item.title}</strong>
    <Meta
      parts={[item.company_name, item.location, period(item.start_date, item.end_date, "aujourd’hui")]}
    />
    <Text>{item.description}</Text>
  </>
);

export const EducationItem = ({ item }) => (
  <>
    <strong>{item.degree || item.institution}</strong>
    <Meta
      parts={[item.degree && item.institution, item.field, period(item.start_date, item.end_date)]}
    />
    <Text>{item.description}</Text>
  </>
);

export const LanguageItem = ({ item }) => (
  <>
    <strong>{item.language}</strong>
    <Meta parts={[languageLevels[item.level]]} />
  </>
);

export const PortfolioItem = ({ item }) => (
  <div className="flex flex-wrap gap-4">
    {item.image_url && (
      <img
        src={item.image_url}
        alt=""
        loading="lazy"
        className="h-24 w-36 rounded-md bg-muted object-cover"
      />
    )}
    <div className="min-w-0 flex-1 basis-40">
      <strong>{item.title}</strong>
      {item.project_url && (
        <p className="mt-1 text-xs">
          <a className="underline" href={item.project_url} target="_blank" rel="noopener noreferrer">
            Voir le projet
          </a>
        </p>
      )}
      <Text>{item.description}</Text>
    </div>
  </div>
);
