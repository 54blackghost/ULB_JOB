import { languageLevels, period } from "../profile/fields";

// Contenu d'un CV : une copie du profil, que le membre adapte ensuite librement.
const pick = (item, names) => Object.fromEntries(names.map((n) => [n, item[n] ?? ""]));

export const fromProfile = (
  { profile, contact, experiences, education, skills, languages },
  email,
) => ({
  full_name:
    profile?.professional_name ||
    [profile?.first_name, profile?.last_name].filter(Boolean).join(" "),
  headline: profile?.headline ?? "",
  email: contact?.contact_email || email || "",
  phone: contact?.phone ?? "",
  location: [profile?.city, profile?.country].filter(Boolean).join(", "),
  link: profile?.linkedin_url || profile?.website_url || "",
  summary: profile?.bio ?? "",
  experiences: experiences.map((e) =>
    pick(e, ["title", "company_name", "location", "start_date", "end_date", "description"]),
  ),
  education: education.map((e) =>
    pick(e, ["institution", "degree", "field", "start_date", "end_date", "description"]),
  ),
  skills: skills.map((s) => s.name).join("\n"),
  languages: languages.map((l) => pick(l, ["language", "level"])),
});

const join = (...parts) => parts.filter(Boolean).join(" · ");
const lines = (text = "") =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

/**
 * Rubriques non vides, dans l'ordre d'affichage. Partagées par l'aperçu et le PDF :
 * les deux montrent toujours la même chose.
 */
export const sections = (cv) =>
  [
    { title: "Profil", items: [{ text: cv.summary }] },
    {
      title: "Expériences professionnelles",
      items: (cv.experiences ?? []).map((e) => ({
        heading: e.title,
        meta: join(
          e.company_name,
          e.location,
          period(e.start_date, e.end_date, e.start_date && "aujourd’hui"),
        ),
        text: e.description,
      })),
    },
    {
      title: "Formation",
      items: (cv.education ?? []).map((e) => ({
        heading: e.degree || e.institution,
        meta: join(e.degree && e.institution, e.field, period(e.start_date, e.end_date)),
        text: e.description,
      })),
    },
    { title: "Compétences", items: [{ text: lines(cv.skills).join(" · ") }] },
    {
      title: "Langues",
      items: [
        {
          text: (cv.languages ?? [])
            .filter((l) => l.language)
            .map((l) => (l.level ? `${l.language} (${languageLevels[l.level]})` : l.language))
            .join(" · "),
        },
      ],
    },
  ]
    .map((s) => ({ ...s, items: s.items.filter((i) => i.heading || i.meta || i.text?.trim()) }))
    .filter((s) => s.items.length);

export const contactLine = (cv) => join(cv.phone, cv.email, cv.location, cv.link);
