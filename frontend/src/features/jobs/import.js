// Lit une annonce copiée ailleurs (WhatsApp, Facebook, LinkedIn, email…) et
// prépare une offre par poste, avec les champs du formulaire. Rien n'est
// enregistré ici : l'administrateur vérifie chaque offre avant de la publier.
// Les annonces en français et en anglais sont comprises.
import { countries, sectors } from "./store";

const MONTHS = [
  "janvier", "fevrier", "mars", "avril", "mai", "juin",
  "juillet", "aout", "septembre", "octobre", "novembre", "decembre",
];
const MONTHS_EN = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
];
// Mots courts qui restent en minuscules dans un intitulé (« Assistant du DG »).
const SMALL_WORDS = new Set(["de", "du", "des", "la", "le", "les", "et", "en", "au", "aux", "a", "d", "l", "pour", "sur"]);
const CAMEROON_CITIES = [
  "yaounde", "douala", "bafoussam", "bamenda", "garoua", "maroua", "ngaoundere", "bertoua",
  "ebolowa", "kribi", "limbe", "buea", "kumba", "dschang", "edea", "nkongsamba", "foumban",
];
// Noms anglais des pays de la liste du site.
const COUNTRY_NAMES = {
  cameroon: "Cameroun", senegal: "Sénégal", "ivory coast": "Côte d’Ivoire", chad: "Tchad",
  guinea: "Guinée", benin: "Bénin", morocco: "Maroc", tunisia: "Tunisie", algeria: "Algérie",
  "south africa": "Afrique du Sud", egypt: "Égypte", ethiopia: "Éthiopie", tanzania: "Tanzanie",
  uganda: "Ouganda", zambia: "Zambie", mauritius: "Maurice", "dr congo": "RD Congo",
};
// Mots-clés → domaine d'activité de la liste du site (français et anglais).
const SECTOR_WORDS = [
  ["Informatique et numérique", /informatique|numerique|digital|logiciel|developpe|cyber|software|microsoft|cloud|devops|data|\bit\b|reseau|network|web/],
  ["Hôtellerie et restauration", /hotel|restaura|cuisin|traiteur|chef\b/],
  ["Banque, finance et assurance", /banque|bancaire|financ|assurance|microfinance|bank/],
  ["BTP et construction", /btp|construction|genie civil|batiment/],
  ["Commerce et vente", /commerc|vente|distribution|supermarche|boutique|sales/],
  ["Communication et marketing", /communication|marketing|publicite|media/],
  ["Comptabilité et gestion", /comptab|audit|gestion|accounting|accountant/],
  ["Santé et social", /sante|medical|hopital|clinique|pharma|social|health|nurse|infirmi/],
  ["Éducation et formation", /education|enseignement|ecole|college|lycee|universit|teacher/],
  ["Transport et logistique", /transport|logisti|transit|chauffeur|driver/],
  ["ONG et développement", /\bong\b|\bngo\b|humanitaire|humanitarian|developpement/],
  ["Agriculture et élevage", /agricult|elevage|agro/],
  ["Énergie et environnement", /energ|environnement|environment|petrol|electricite|solaire/],
  ["Industrie et maintenance", /industri|maintenance|usine|production/],
  ["Télécommunications", /telecom/],
  ["Tourisme et événementiel", /tourism|evenement|event/],
  ["Sécurité", /securite|gardiennage|vigile/],
  ["Droit et juridique", /droit|juridique|avocat|notaire|legal|lawyer/],
  ["Ressources humaines", /ressources humaines|\brh\b|human resources|\bhr\b/],
  ["Administration et secrétariat", /administrati|secretar/],
  ["Design et création", /design|graphis|creation/],
  ["Artisanat et métiers manuels", /artisan|menuis|couture|soudure/],
];

/** Minuscules sans accents, pour comparer. */
const plain = (text) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’`]/g, "'").toLowerCase();

// Émojis, variantes, peau, liaisons, touches : retirés du texte.
const EMOJI = /\p{Extended_Pictographic}|\p{Emoji_Modifier}|[\u{1F1E6}-\u{1F1FF}]|\uFE0F|\u200D|\u20E3/gu;
const BULLET = /^[\s\-–—•*·>→✓✔]+/u;
const clean = (line) =>
  line
    .replace(EMOJI, " ")
    .replace(BULLET, "")
    .replace(/\*/g, "") // gras WhatsApp ou LinkedIn : *texte*
    .replace(/\s+/g, " ")
    .trim();

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/** « ASSISTANT DU DG » → « Assistant du DG ». Un intitulé déjà en casse mixte est gardé. */
export const smartCase = (text) => {
  if (text !== text.toUpperCase()) return capitalize(text);
  const words = text.toLowerCase().split(" ");
  return words
    .map((word, i) => {
      if (i > 0 && SMALL_WORDS.has(word)) return word;
      // Sigle court (RH, DG, BTS) : laissé en majuscules.
      if (/^[a-z]{2,3}$/.test(word) && !SMALL_WORDS.has(word) && !/[aeiouy]/.test(word.slice(1)))
        return word.toUpperCase();
      return capitalize(word);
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
  return { min: low, max: high, currency: /€|\beur/i.test(text) ? "EUR" : /\$|usd/i.test(text) ? "USD" : "XAF" };
};

/** « 03-05 ans », « 5+ years » → niveau du formulaire, d'après le minimum demandé. */
export const experienceLevel = (text) => {
  const value = plain(text);
  if (/debutant|sans experience|aucune experience|entry level|junior|no experience/.test(value))
    return "Débutant / 0 à 2 ans";
  const years = value.match(/\d+/);
  if (!years) return null;
  const min = Number(years[0]);
  if (min < 2) return "Débutant / 0 à 2 ans";
  if (min < 5) return "2 à 5 ans";
  if (min < 10) return "5 à 10 ans";
  return "10 ans et plus";
};

export const guessSector = (text) => {
  const value = plain(text ?? "");
  if (!value.trim()) return null;
  const exact = sectors.find((s) => plain(s) === value);
  return exact ?? SECTOR_WORDS.find(([, words]) => words.test(value))?.[0] ?? null;
};

const contractOf = (text) => {
  const value = plain(text);
  if (/\bcdd\b|fixed.term/.test(value)) return "CDD";
  if (/\bcdi\b|permanent/.test(value)) return "CDI";
  if (/\bstag|internship|\bintern\b/.test(value)) return "Stage";
  if (/freelance/.test(value)) return "Freelance";
  if (/temps partiel|mi-temps|part.time/.test(value)) return "Temps partiel";
  if (/\bmission\b|interim|consultan/.test(value)) return "Mission";
  if (/full.time|temps plein/.test(value)) return "CDI";
  return null;
};

const workModeOf = (text) => {
  const value = plain(text);
  if (/hybrid/.test(value)) return "Hybride";
  if (/remote|teletravail|a distance|work from home/.test(value)) return "À distance";
  return null;
};

/** Dernière date citée : « du 22 au 24 décembre 2026 », « January 19, 2027 », « 24/12/2026 ». */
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
  const month = (name) => (MONTHS.indexOf(name) + 1 || MONTHS_EN.indexOf(name) + 1);
  const names = [...MONTHS, ...MONTHS_EN].join("|");
  for (const [, day, name, year] of value.matchAll(new RegExp(`(\\d{1,2})(?:er|st|nd|rd|th)?\\s+(${names})\\s*(\\d{4})?`, "g")))
    add(day, month(name), year);
  for (const [, name, day, year] of value.matchAll(new RegExp(`(${MONTHS_EN.join("|")})\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s*(\\d{4})?`, "g")))
    add(day, month(name), year);
  for (const [, day, m, year] of value.matchAll(/\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})\b/g))
    add(day, Number(m), year);
  if (!dates.length) return null;
  return new Date(Math.max(...dates)).toISOString().slice(0, 10);
};

// Début de la partie « comment postuler ».
const FOOTER = /^(candidatures?|dossiers?|pour postuler|comment postuler|modalites|n\.?\s?b\b|date limite de depot|envoy|adresser|deposer|les candidats|interesse|postule|apply|to apply|how to apply|send (your )?(cv|resume)|feel free|reach out|contact us|interested)/;
const isFooter = (raw, text) => raw.includes("📩") || FOOTER.test(plain(text));
const BANNER = /^(offres? d.?emploi|avis de recrutement|recrutement|on recrute|nous recrutons|urgent|job alert|we.?re hiring|we are hiring|hiring)\W*$/;

/** Début d'un poste : « 👤 01 ASSISTANT RH », « 02 COMPTABLES », « Poste : Comptable ». */
const positionTitle = (raw, text) => {
  const named = text.match(/^(?:poste|position|job title|intitule du poste)\s*:\s*(.{3,})$/i);
  if (named) return { count: 1, title: named[1] };
  const numbered = text.match(/^(\d{1,3})\s*(?:x\s*)?([A-ZÀ-ÖØ-Þ][^:]{2,})$/u);
  if (numbered && (raw.includes("👤") || numbered[2] === numbered[2].toUpperCase()))
    return { count: Number(numbered[1]), title: numbered[2] };
  if (raw.includes("👤") && text.length >= 3 && !text.includes(":")) return { count: 1, title: text };
  return null;
};

const cut = (text) => text.replace(/[\s|:–—-]+$/, "").replace(/^(an?|un|une|des)\s+/i, "").trim();

/**
 * Accroche d'une annonce sans liste de postes :
 * « EY is Hiring | Cybersecurity Professionals », « Kola recrute un comptable »,
 * « Are you a Microsoft 365 specialist who… », « We're looking for a nurse… ».
 */
const headline = (lines) => {
  for (const { text } of lines.slice(0, 4)) {
    let m = text.match(/^(.+?)\s+(?:is|are)\s+hiring\b\W*(.*)$/i);
    if (m) return { company: cut(m[1]), title: cut(m[2]) };
    m = text.match(/^(?:we'?re|we are|now)\s+hiring\b\W*(.*)$/i);
    if (m?.[1]) return { title: cut(m[1]) };
    m = text.match(/^(.+?)\s+recrute\s*(?:un|une|des)?\s*(?:\(e\))?\W*(.+)$/i);
    if (m && !/^(on|nous)$/i.test(m[1])) return { company: cut(m[1]), title: cut(m[2]) };
    m = text.match(/^are you an?\s+(.+?)(?:\s+(?:who|with|that|looking|ready)\b|\?)/i);
    if (m) return { title: cut(m[1]) };
  }
  for (const { text } of lines.slice(0, 6)) {
    const m = text.match(/\b(?:looking for|recherch(?:e|ons))\s+(?:an?\s+|un\s+|une\s+|des\s+)?(.+?)(?:\s+(?:with|who|to|in|for|avec|pour|ayant)\b|[.!,]|$)/i);
    if (m && m[1].length <= 80) return { title: cut(m[1]) };
  }
  return null;
};

/** Organisation citée dans « Join WFP's Technology Division » ou « Rejoignez Kola ». */
const joinedCompany = (text) =>
  text.match(/\b(?:[Jj]oin|[Rr]ejoignez(?:-nous chez)?|chez)\s+(?:the\s+)?([A-Z][\w&.-]*(?:\s+[A-Z][\w&.-]*){0,2}?)(?:['’]s\b|[\s,.!]|$)/)?.[1] ?? null;

/** Range les lignes « Libellé : valeur » d'un bloc dans des champs. */
const readBlock = (lines) => {
  const found = { requirements: [], responsibilities: [], notes: [] };
  let list = null;
  for (const { raw, text } of lines) {
    const pair = text.match(/^([^:]{2,40}?)\s*:\s*(.*)$/);
    const label = pair ? plain(pair[1]) : "";
    const value = pair ? pair[2].trim() : text;
    if (raw.includes("📍") || /^(lieu|localisation|ville|adresse|zone|location|based in|lieu de travail)/.test(label)) found.location = value;
    else if (/^(entreprise|societe|company|employeur|employer|organisation|organization|structure|client)$/.test(label)) found.company = value;
    else if (/^(secteur|domaine|industry|sector)/.test(label)) found.sector = value;
    else if (/^(experience|exp\b)/.test(label)) {
      found.experience = value;
      found.requirements.push(`Expérience : ${value}`);
    } else if (raw.includes("💰") || /^(salaire|remuneration|salary|compensation|package)/.test(label)) found.salary = value;
    else if (/^((type de )?contrat|contract|employment type|job type)/.test(label)) found.contract = value;
    else if (/^(date limite|delai|deadline|closing date)/.test(label)) found.deadline = value;
    else if (/^sexe|^gender/.test(label)) {
      if (!/indifferent|any/.test(plain(value))) found.requirements.push(`Sexe : ${value}`);
    } else if (/^(missions?|taches|responsabilites|activites|responsibilities|key responsibilities|duties|what you.ll do|your role)/.test(label)) {
      list = "responsibilities";
      if (value) found.responsibilities.push(value);
    } else if (/^(profil|qualifications?|exigences|conditions|(key )?requirements|what we.re looking for|skills|competences|you have)/.test(label)) {
      list = "requirements";
      if (value) found.requirements.push(value);
    } else if (raw.includes("📚") || /^(formation|diplome|niveau|etudes?|education)/.test(label)) {
      found.requirements.push(pair ? `${pair[1].trim()} : ${value}` : `Formation : ${value}`);
    } else if (pair && value && !/^https?$/.test(label)) found.requirements.push(`${pair[1].trim()} : ${value}`);
    else if (BULLET.test(raw) || raw.includes("➕")) found[list ?? "requirements"].push(text);
    else found.notes.push(text);
  }
  return found;
};

const countryOf = (text) => {
  const value = plain(text);
  const word = (name) => new RegExp(`\\b${plain(name)}\\b`).test(value);
  const country = countries.find((c) => c !== "Autre pays africain" && word(c));
  if (country) return country;
  const english = Object.keys(COUNTRY_NAMES).find(word);
  if (english) return COUNTRY_NAMES[english];
  return CAMEROON_CITIES.some((city) => value.includes(city)) ? "Cameroun" : null;
};

const clip = (text, max) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);
const money = (value, currency) =>
  `${value.toLocaleString("fr-FR")} ${currency === "XAF" ? "FCFA" : currency}`;
const sameName = (a, b) => plain(a).replace(/\W/g, "") === plain(b).replace(/\W/g, "");

/** Vrai si le texte n'est qu'un ou plusieurs liens : il faut alors coller la publication. */
export const onlyLinks = (input) =>
  /https?:\/\//.test(input) && !input.replace(/https?:\/\/\S+/g, "").trim();

/**
 * Découpe une annonce en offres prêtes à vérifier.
 * Renvoie [{ values, warnings }] : values a les noms de champs du formulaire d'offre.
 */
export const parseAnnouncement = (input, { categories = [], companies = [], today = new Date() } = {}) => {
  if (onlyLinks(input)) return [];
  const lines = input
    .split(/\r?\n/)
    .map((raw) => ({ raw, text: clean(raw) }))
    .filter((l) => l.text);
  if (!lines.length) return [];

  const footerAt = lines.findIndex((l, i) => i > 0 && isFooter(l.raw, l.text));
  const body = footerAt < 0 ? lines : lines.slice(0, footerAt);
  const footer = footerAt < 0 ? [] : lines.slice(footerAt);

  // Bannière, en-tête commun, puis un bloc par poste.
  const starts = body.flatMap((l, i) => (positionTitle(l.raw, l.text) ? [i] : []));
  const banner = body.filter((l) => BANNER.test(plain(l.text)));
  const header = body.slice(0, starts[0] ?? body.length).filter((l) => !banner.includes(l));
  const blocks = starts.length
    ? starts.map((start, i) => body.slice(start, starts[i + 1] ?? body.length))
    : [header];

  const common = readBlock(header);
  const hook = starts.length ? null : headline(header);
  const allText = lines.map((l) => l.text).join("\n");
  const footerText = footer.map((l) => l.text).join("\n");
  const email = allText.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/)?.[0] ?? null;
  const url = (footerText || allText).match(/https?:\/\/[^\s)]+/)?.[0] ?? null;
  const deadline = latestDate([common.deadline, footerText].filter(Boolean).join("\n"), today);
  const urgent = /urgent/.test(plain(allText));

  return blocks.map((block) => {
    const head = starts.length ? positionTitle(block[0].raw, block[0].text) : null;
    const own = starts.length ? readBlock(block.slice(1)) : { requirements: [], responsibilities: [], notes: [] };
    const pick = (key) => own[key] ?? common[key];
    const warnings = [];
    const companyName = pick("company") ?? hook?.company ?? joinedCompany(allText);
    const company = companyName && companies.find((c) => sameName(c.name, companyName));

    const title = smartCase((head?.title ?? hook?.title ?? "").trim());
    if (!title) warnings.push("Intitulé du poste introuvable : saisis-le.");
    else if (!head) warnings.push("Intitulé déduit de la phrase d’accroche : vérifie-le.");

    const wholeText = block.concat(header).map((l) => l.text).join("\n");
    const place = pick("location") ?? "";
    const mode = workModeOf(place) ?? workModeOf(wholeText);
    let [city = "", ...rest] = place.split(/[,–-]/).map((s) => s.trim());
    if (workModeOf(city)) [city, rest] = mode === "À distance" ? ["À distance", rest] : [rest[0] ?? "", rest.slice(1)];
    if (!city) warnings.push("Ville introuvable : saisis-la.");
    const found = countryOf(`${place}\n${wholeText}`);
    if (!found) warnings.push("Pays absent de l’annonce : Cameroun par défaut, à vérifier.");

    const sector = guessSector(pick("sector")) ?? guessSector(title) ?? guessSector(wholeText);
    if (!sector) warnings.push("Domaine d’activité non reconnu : choisis-le.");

    let contract = contractOf(pick("contract") ?? wholeText);
    if (!contract) {
      contract = "CDI";
      warnings.push("Type de contrat absent de l’annonce : CDI par défaut, à vérifier.");
    }
    const categoryWord = { Stage: /stage/i, Freelance: /freelance/i, Mission: /freelance|mission/i }[contract] ?? /emploi/i;
    const category =
      categories.find((c) => categoryWord.test(c.name)) ??
      categories.find((c) => /emploi/i.test(c.name)) ??
      categories[0];

    if (!company)
      warnings.push(
        companyName
          ? `« ${companyName} » n’est pas dans tes entreprises : son nom sera affiché seul, sans fiche.`
          : "Entreprise non citée : l’offre affichera « Entreprise non communiquée ».",
      );

    const salary = pick("salary") ? parseSalary(pick("salary")) : null;
    const experience = pick("experience") ?? wholeText.match(/\d+\s*\+?\s*(?:years?|ans)\b(?:\s+(?:of\s+)?(?:experience|d.?exp[ée]rience))?/i)?.[0];
    const level = experience ? experienceLevel(experience) : null;
    if (deadline && deadline < today.toISOString().slice(0, 10))
      warnings.push("La date limite de l’annonce est passée.");

    const requirements = [...common.requirements, ...own.requirements];
    const facts = [
      city === "À distance"
        ? "en télétravail"
        : `à ${city || "lieu à préciser"}${rest.length ? ` (${rest.join(", ")})` : ""}`,
      experience && `Expérience : ${experience}`,
      salary &&
        `Salaire : ${money(salary.min, salary.currency)}${salary.max !== salary.min ? ` à ${money(salary.max, salary.currency)}` : ""}`,
    ].filter(Boolean);
    const description = (
      starts.length
        ? [
            ...header.map((l) => l.text),
            "",
            head.count > 1 ? `${head.count} postes à pourvoir : ${title}` : `Poste : ${title}`,
            ...block.slice(1).map((l) => l.text),
          ]
        : header.map((l) => l.text)
    )
      .join("\n")
      .replace(/^\n+|\n+$/g, "");

    return {
      warnings,
      values: {
        title,
        company_id: company?.id ?? "",
        company_name: company ? null : companyName ? clip(companyName, 160) : null,
        category_id: category?.id ?? "",
        sector: sector ?? "",
        contract_type: contract,
        location_type: mode ?? "Sur site",
        country: found ?? "Cameroun",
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
        short_description: clip(`${title || "Offre"} ${facts.join(" · ")}`, 400),
        description: description.length >= 20 ? clip(description, 20000) : `${description}\n${facts.join("\n")}`.trim(),
        responsibilities: [...common.responsibilities, ...own.responsibilities],
        requirements,
        required_skills: [],
        benefits: null,
        is_urgent: urgent,
      },
    };
  });
};
