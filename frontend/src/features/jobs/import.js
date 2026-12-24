// Lit une annonce copiée ailleurs (WhatsApp, Facebook, email…) et prépare une
// offre par poste, avec les champs du formulaire. Rien n'est enregistré ici :
// l'administrateur vérifie chaque offre avant de la publier.
import { countries, sectors } from "./store";

const MONTHS = [
  "janvier", "fevrier", "mars", "avril", "mai", "juin",
  "juillet", "aout", "septembre", "octobre", "novembre", "decembre",
];
// Mots courts qui restent en minuscules dans un intitulé (« Assistant du DG »).
const SMALL_WORDS = new Set(["de", "du", "des", "la", "le", "les", "et", "en", "au", "aux", "a", "d", "l", "pour", "sur"]);
const CAMEROON_CITIES = [
  "yaounde", "douala", "bafoussam", "bamenda", "garoua", "maroua", "ngaoundere", "bertoua",
  "ebolowa", "kribi", "limbe", "buea", "kumba", "dschang", "edea", "nkongsamba", "foumban",
];
// Mots-clés → domaine d'activité de la liste du site.
const SECTOR_WORDS = [
  ["Hôtellerie et restauration", /hotel|restaura|cuisin|traiteur/],
  ["Banque, finance et assurance", /banque|bancaire|financ|assurance|microfinance/],
  ["BTP et construction", /btp|construction|genie civil|batiment/],
  ["Commerce et vente", /commerc|vente|distribution|supermarche|boutique/],
  ["Communication et marketing", /communication|marketing|publicite|media/],
  ["Comptabilité et gestion", /comptab|audit|gestion/],
  ["Informatique et numérique", /informatique|numerique|digital|logiciel|developpe/],
  ["Santé et social", /sante|medical|hopital|clinique|pharma|social/],
  ["Éducation et formation", /education|enseignement|ecole|college|lycee|universit/],
  ["Transport et logistique", /transport|logistique|transit/],
  ["ONG et développement", /\bong\b|humanitaire|developpement/],
  ["Agriculture et élevage", /agricult|elevage|agro/],
  ["Énergie et environnement", /energie|environnement|petrol|electricite|solaire/],
  ["Industrie et maintenance", /industri|maintenance|usine|production/],
  ["Télécommunications", /telecom/],
  ["Tourisme et événementiel", /tourisme|evenement/],
  ["Sécurité", /securite|gardiennage/],
  ["Droit et juridique", /droit|juridique|avocat|notaire/],
  ["Ressources humaines", /ressources humaines|\brh\b|recrutement/],
  ["Administration et secrétariat", /administration|secretariat/],
  ["Design et création", /design|graphis|creation/],
  ["Artisanat et métiers manuels", /artisan|menuis|couture|soudure/],
];

/** Minuscules sans accents, pour comparer. */
const plain = (text) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Émojis, variantes, peau, liaisons, touches : retirés du texte.
const EMOJI = /\p{Extended_Pictographic}|\p{Emoji_Modifier}|[\u{1F1E6}-\u{1F1FF}]|\uFE0F|\u200D|\u20E3/gu;
const clean = (line) =>
  line
    .replace(EMOJI, " ")
    .replace(/^[\s\-–—•*·>→✓✔]+/u, "")
    .replace(/\s+/g, " ")
    .trim();

/** « ASSISTANT DU DG » → « Assistant du DG ». Un intitulé déjà en casse mixte est gardé. */
export const smartCase = (text) => {
  if (text !== text.toUpperCase()) return text;
  const words = text.toLowerCase().split(" ");
  return words
    .map((word, i) => {
      const upper = word.toUpperCase();
      if (i > 0 && SMALL_WORDS.has(word)) return word;
      // Sigle court (RH, DG, BTS) : laissé en majuscules.
      if (/^[a-z]{2,3}$/.test(word) && !SMALL_WORDS.has(word) && !/[aeiouy]/.test(word.slice(1)))
        return upper;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
};

/** Montants d'une ligne de salaire : « 250.000f », « 150 000 - 200 000 FCFA », « 300k ». */
export const parseSalary = (text) => {
  const amounts = [];
  const pattern = /(\d{1,3}(?:[.\s\u00a0\u202f,]\d{3})+|\d+)\s*(k|mille)?/gi;
  for (const [, digits, thousand] of text.matchAll(pattern)) {
    let value = Number(digits.replace(/\D/g, ""));
    if (thousand) value *= 1000;
    if (value >= 1000) amounts.push(value);
  }
  if (!amounts.length) return null;
  const [low, high = low] = amounts.slice(0, 2).sort((a, b) => a - b);
  return { min: low, max: high, currency: /€|\beur/i.test(text) ? "EUR" : "XAF" };
};

/** « 03-05 ans » → niveau du formulaire, d'après le minimum demandé. */
export const experienceLevel = (text) => {
  const value = plain(text);
  if (/debutant|sans experience|aucune experience/.test(value)) return "Débutant / 0 à 2 ans";
  const years = value.match(/\d+/);
  if (!years) return null;
  const min = Number(years[0]);
  if (min < 2) return "Débutant / 0 à 2 ans";
  if (min < 5) return "2 à 5 ans";
  if (min < 10) return "5 à 10 ans";
  return "10 ans et plus";
};

export const guessSector = (text) => {
  const value = plain(text);
  const exact = sectors.find((s) => plain(s) === value);
  return exact ?? SECTOR_WORDS.find(([, words]) => words.test(value))?.[0] ?? null;
};

const contractOf = (text) => {
  const value = plain(text);
  if (/\bcdd\b/.test(value)) return "CDD";
  if (/\bcdi\b/.test(value)) return "CDI";
  if (/\bstag/.test(value)) return "Stage";
  if (/freelance|consultant/.test(value)) return "Freelance";
  if (/temps partiel|mi-temps/.test(value)) return "Temps partiel";
  if (/\bmission\b|interim/.test(value)) return "Mission";
  return null;
};

/** Dernière date citée : « du 22 au 24 décembre 2026 », « 24/12/2026 ». */
export const latestDate = (text, today = new Date()) => {
  const dates = [];
  const value = plain(text);
  const add = (day, month, year) => {
    let y = Number(year) || today.getFullYear();
    if (y < 100) y += 2000;
    const date = new Date(Date.UTC(y, month - 1, Number(day)));
    if (!year && date < today) date.setUTCFullYear(y + 1);
    if (date.getUTCMonth() === month - 1) dates.push(date);
  };
  const named = new RegExp(`(\\d{1,2})(?:er)?\\s+(${MONTHS.join("|")})\\s*(\\d{4})?`, "g");
  for (const [, day, month, year] of value.matchAll(named)) add(day, MONTHS.indexOf(month) + 1, year);
  for (const [, day, month, year] of value.matchAll(/\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})\b/g))
    add(day, Number(month), year);
  if (!dates.length) return null;
  return new Date(Math.max(...dates)).toISOString().slice(0, 10);
};

const isFooter = (raw, text) =>
  raw.includes("📩") ||
  /^(candidatures?|dossiers?|pour postuler|comment postuler|modalites|n\.?\s?b\b|date limite de depot|envoy|adresser|deposer|les candidats|interesse)/.test(plain(text));
const BANNER = /^(offres? d.?emploi|avis de recrutement|recrutement|on recrute|urgent|job)\b/;

/** Début d'un poste : « 👤 01 ASSISTANT RH », « 02 COMPTABLES », « Poste : Comptable ». */
const positionTitle = (raw, text) => {
  const named = text.match(/^poste\s*:\s*(.{3,})$/i);
  if (named) return { count: 1, title: named[1] };
  const numbered = text.match(/^(\d{1,3})\s*(?:x\s*)?([A-ZÀ-ÖØ-Þ][^:]{2,})$/u);
  if (numbered && (raw.includes("👤") || numbered[2] === numbered[2].toUpperCase()))
    return { count: Number(numbered[1]), title: numbered[2] };
  if (raw.includes("👤") && text.length >= 3 && !text.includes(":")) return { count: 1, title: text };
  return null;
};

/** Range les lignes « Libellé : valeur » d'un bloc dans des champs. */
const readBlock = (lines) => {
  const found = { requirements: [], responsibilities: [], notes: [] };
  let list = null;
  for (const { raw, text } of lines) {
    const pair = text.match(/^([^:]{2,40}?)\s*:\s*(.*)$/);
    const label = pair ? plain(pair[1]) : "";
    const value = pair ? pair[2].trim() : text;
    if (raw.includes("📍") || /^(lieu|localisation|ville|adresse|zone)/.test(label)) found.location = value;
    else if (/^(secteur|domaine)/.test(label)) found.sector = value;
    else if (/^(experience|exp\b)/.test(label)) {
      found.experience = value;
      found.requirements.push(`Expérience : ${value}`);
    } else if (raw.includes("💰") || /^(salaire|remuneration)/.test(label)) found.salary = value;
    else if (/^(type de )?contrat/.test(label)) found.contract = value;
    else if (/^(date limite|delai|deadline)/.test(label)) found.deadline = value;
    else if (/^sexe/.test(label)) {
      if (!/indifferent/.test(plain(value))) found.requirements.push(`Sexe : ${value}`);
    } else if (/^(missions?|taches|responsabilites|activites)/.test(label)) {
      list = "responsibilities";
      if (value) found.responsibilities.push(value);
    } else if (/^(profil|qualifications?|exigences|conditions)/.test(label)) {
      list = "requirements";
      if (value) found.requirements.push(value);
    } else if (raw.includes("📚") || /^(formation|diplome|niveau|etudes?)/.test(label)) {
      found.requirements.push(pair ? `${pair[1].trim()} : ${value}` : `Formation : ${value}`);
    } else if (pair && value) found.requirements.push(`${pair[1].trim()} : ${value}`);
    else if (/^[\s➕\-–•*·✓✔]/u.test(raw) || raw.includes("➕")) found[list ?? "requirements"].push(text);
    else found.notes.push(text);
  }
  return found;
};

const countryOf = (text) => {
  const value = plain(text);
  const country = countries.find(
    (c) => c !== "Autre pays africain" && new RegExp(`\\b${plain(c)}\\b`).test(value),
  );
  if (country) return country;
  return CAMEROON_CITIES.some((city) => value.includes(city)) ? "Cameroun" : null;
};

const clip = (text, max) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);
const money = (value) => `${value.toLocaleString("fr-FR")} FCFA`;

/**
 * Découpe une annonce en offres prêtes à vérifier.
 * Renvoie [{ values, warnings }] : values a les noms de champs du formulaire d'offre.
 */
export const parseAnnouncement = (input, { categories = [], today = new Date() } = {}) => {
  const lines = input
    .split(/\r?\n/)
    .map((raw) => ({ raw, text: clean(raw) }))
    .filter((l) => l.text);
  if (!lines.length) return [];

  const footerAt = lines.findIndex((l) => isFooter(l.raw, l.text));
  const body = footerAt < 0 ? lines : lines.slice(0, footerAt);
  const footer = footerAt < 0 ? [] : lines.slice(footerAt);

  // Bannière, en-tête commun, puis un bloc par poste.
  const starts = body.flatMap((l, i) => (positionTitle(l.raw, l.text) ? [i] : []));
  const banner = body.filter((l) => BANNER.test(plain(l.text)));
  const header = body.slice(0, starts[0] ?? body.length).filter((l) => !banner.includes(l));
  const blocks = starts.length
    ? starts.map((start, i) => body.slice(start, starts[i + 1] ?? body.length))
    : [body.filter((l) => !banner.includes(l))];

  const common = readBlock(header);
  const footerText = footer.map((l) => l.text).join("\n");
  const email = (footerText + "\n" + input).match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/)?.[0] ?? null;
  const url = footerText.match(/https?:\/\/[^\s)]+/)?.[0] ?? null;
  const deadline =
    latestDate([common.deadline, footerText].filter(Boolean).join("\n"), today) ?? null;
  const urgent = banner.some((l) => /urgent/.test(plain(l.text)));

  return blocks.map((block) => {
    const head = starts.length ? positionTitle(block[0].raw, block[0].text) : null;
    const own = readBlock(starts.length ? block.slice(1) : block);
    const pick = (key) => own[key] ?? common[key];
    const warnings = [];

    const title = head ? smartCase(head.title.trim()) : "";
    if (!title) warnings.push("Intitulé du poste introuvable : saisis-le.");

    const [city = "", ...rest] = (pick("location") ?? "").split(/[,–-]/).map((s) => s.trim());
    if (!city) warnings.push("Ville introuvable : saisis-la.");
    const wholeText = block.concat(header).map((l) => l.text).join("\n");
    const country = countryOf(`${pick("location") ?? ""}\n${wholeText}`) ?? "Cameroun";

    const sector = guessSector(pick("sector") ?? "") ?? guessSector(`${title} ${wholeText}`);
    if (!sector) warnings.push("Domaine d’activité non reconnu : choisis-le.");

    let contract = contractOf(pick("contract") ?? wholeText);
    if (!contract) {
      contract = "CDI";
      warnings.push("Type de contrat absent de l’annonce : CDI par défaut, à vérifier.");
    }
    const categoryWord = { Stage: /stage/i, Freelance: /freelance/i }[contract] ?? /emploi/i;
    const category = categories.find((c) => categoryWord.test(c.name)) ?? categories[0];

    const salary = pick("salary") ? parseSalary(pick("salary")) : null;
    const level = pick("experience") ? experienceLevel(pick("experience")) : null;
    if (deadline && deadline < today.toISOString().slice(0, 10))
      warnings.push("La date limite de l’annonce est passée.");

    const requirements = [...common.requirements, ...own.requirements];
    const facts = [
      `${city || "Lieu à préciser"}${rest.length ? ` (${rest.join(", ")})` : ""}`,
      pick("experience") && `Expérience : ${pick("experience")}`,
      salary && `Salaire : ${money(salary.min)}${salary.max !== salary.min ? ` à ${money(salary.max)}` : ""}`,
    ].filter(Boolean);
    const description = [
      ...header.map((l) => l.text),
      "",
      head && head.count > 1 ? `${head.count} postes à pourvoir : ${title}` : title && `Poste : ${title}`,
      ...block.slice(starts.length ? 1 : 0).map((l) => l.text),
    ]
      .filter((line) => line !== null && line !== undefined && line !== false)
      .join("\n")
      .replace(/^\n+|\n+$/g, "");

    return {
      warnings,
      values: {
        title,
        category_id: category?.id ?? "",
        sector: sector ?? "",
        contract_type: contract,
        location_type: "Sur site",
        country,
        city: clip(city, 80),
        address: rest.length ? clip(rest.join(", "), 250) : null,
        experience_level: level,
        salary_min: salary?.min ?? null,
        salary_max: salary?.max ?? null,
        currency: salary?.currency ?? "XAF",
        deadline,
        contact_email: email,
        application_url: url,
        apply_instructions: footerText ? clip(footerText, 3000) : null,
        short_description: clip(`${title || "Offre"} à ${facts.join(" · ")}`, 400),
        description: description.length >= 20 ? clip(description, 20000) : `${description}\n${facts.join("\n")}`,
        responsibilities: [...common.responsibilities, ...own.responsibilities],
        requirements,
        required_skills: [],
        benefits: null,
        is_urgent: urgent,
      },
    };
  });
};
