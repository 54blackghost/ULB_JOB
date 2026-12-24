// @vitest-environment node
import { expect, test } from "vitest";
import {
  experienceLevel,
  latestDate,
  parseAnnouncement,
  parseSalary,
  smartCase,
} from "../features/jobs/import";

const categories = [
  { id: "k-design", name: "Design" },
  { id: "k-emploi", name: "Emploi" },
  { id: "k-stage", name: "Stage" },
];
const today = new Date("2026-12-20T10:00:00Z");
const parse = (text) => parseAnnouncement(text, { categories, today });

// L'annonce réelle fournie pour concevoir l'outil.
const fne = `🌟 OFFRE D'EMPLOI 🌟

📍 Yaoundé, Centre Ville
Secteur d'activité : Hôtellerie

👤 01 ASSISTANT RH
🎯 Profil recherché :
⚧️ Sexe : Indifférent
🙎🏽‍♀️ Âge: 25-35 ans
💼 Expérience : 03-05 ans
📚 Bac+3 GRH, Droit ou Administration
💰 Salaire : 250.000f


👤 01 RÉCEPTIONNISTE
🎯 Profil recherché :
⚧️ Sexe : Indifférent
🙎🏽‍♀️ Âge: 25-35 ans
💼 Expérience : 02-05 ans
📚 Formation en Hôtellerie
💰 Salaire : 200.000FCFA
➕ Avoir une TRÈS belle présentation physique
➕ S'exprimer en plusieurs langues


👤 01 ASSISTANT DU DG
🎯 Profil recherché :
⚧️ Sexe : Indifférent
🙎🏽‍♀️ Âge: 25-35 ans
💼 Expérience : 04 ans
📚 BTS en Secrétariat de Direction
💰 Salaire : 400.000FCFA
➕ Bilinguisme exogei

📩 Candidature :
Les candidats correspondant aux critères sont priés de déposer le cv sur lequel est marqué le numéro FNE sur le site de la BOURSE DE L'EMPLOI YA-FE 2026 au Palais des Congrès du 22 au 24 Décembre 2026.

NB:
1. L'enregistrement dans une agence FNE est préalable à tout dépôt de candidature
2. Le numéro d'enregistrement FNE délivré en agence devra être saisi directement sur le cv
3. Toute candidature ne répondant pas à ces critères ne sera pas considérée`;

test("l'annonce FNE donne trois offres, une par poste", () => {
  const offers = parse(fne);
  expect(offers.map((o) => o.values.title)).toEqual(["Assistant RH", "Réceptionniste", "Assistant du DG"]);
  const [rh, reception, dg] = offers.map((o) => o.values);
  for (const offer of [rh, reception, dg])
    expect(offer).toMatchObject({
      city: "Yaoundé",
      address: "Centre Ville",
      country: "Cameroun",
      sector: "Hôtellerie et restauration",
      contract_type: "CDI",
      category_id: "k-emploi",
      currency: "XAF",
      deadline: "2026-12-24",
      application_url: null,
      contact_email: null,
    });
  expect([rh.salary_min, rh.salary_max, reception.salary_max, dg.salary_min]).toEqual([
    250000, 250000, 200000, 400000,
  ]);
  expect([rh.experience_level, reception.experience_level, dg.experience_level]).toEqual([
    "2 à 5 ans", "2 à 5 ans", "2 à 5 ans",
  ]);
  expect(rh.requirements).toEqual([
    "Âge : 25-35 ans",
    "Expérience : 03-05 ans",
    "Formation : Bac+3 GRH, Droit ou Administration",
  ]);
  expect(reception.requirements).toContain("Avoir une TRÈS belle présentation physique");
  expect(reception.requirements).toContain("S'exprimer en plusieurs langues");
  expect(dg.requirements).toContain("Bilinguisme exogei");
  // Le bloc d'un poste ne déborde pas sur le suivant.
  expect(rh.requirements.join()).not.toMatch(/langues|Bilinguisme/);
});

test("les instructions de candidature et les descriptions sont reprises sans émojis", () => {
  const [rh] = parse(fne).map((o) => o.values);
  expect(rh.apply_instructions).toMatch(/^Candidature :\nLes candidats/);
  expect(rh.apply_instructions).toContain("numéro FNE");
  expect(rh.apply_instructions).toContain("3. Toute candidature");
  expect(rh.description).toContain("Poste : Assistant RH");
  expect(rh.description).toContain("Secteur d'activité : Hôtellerie");
  expect(rh.description).not.toMatch(/Réceptionniste|OFFRE D'EMPLOI/);
  expect(rh.short_description.replace(/\s/g, " ")).toBe(
    "Assistant RH à Yaoundé (Centre Ville) · Expérience : 03-05 ans · Salaire : 250 000 FCFA",
  );
  expect(rh.description + rh.apply_instructions + rh.short_description).not.toMatch(
    /\p{Extended_Pictographic}/u,
  );
  expect(rh.description.length).toBeGreaterThanOrEqual(20);
});

test("seul le contrat deviné est signalé dans l'annonce FNE", () => {
  for (const { warnings } of parse(fne))
    expect(warnings).toEqual(["Type de contrat absent de l’annonce : CDI par défaut, à vérifier."]);
});

test("une annonce simple, sans liste de postes, donne une offre", () => {
  const [offer] = parse(`URGENT
Poste : Comptable
Lieu : Douala - Akwa
Contrat : CDD de 6 mois
Expérience : débutant accepté
Salaire : 150 000 - 200 000 FCFA
Missions :
- Tenir la comptabilité
- Préparer les déclarations
Envoyer CV et lettre à recrutement@kola.cm avant le 15/01/2027`);
  expect(offer.warnings).toEqual([]);
  expect(offer.values).toMatchObject({
    title: "Comptable",
    city: "Douala",
    address: "Akwa",
    contract_type: "CDD",
    experience_level: "Débutant / 0 à 2 ans",
    salary_min: 150000,
    salary_max: 200000,
    responsibilities: ["Tenir la comptabilité", "Préparer les déclarations"],
    contact_email: "recrutement@kola.cm",
    deadline: "2027-01-15",
    sector: "Comptabilité et gestion",
    is_urgent: true,
  });
  expect(offer.values.apply_instructions).toMatch(/^Envoyer CV/);
});

test("un stage va dans la catégorie Stage, et ce qui manque est signalé", () => {
  const [offer] = parse("👤 02 STAGIAIRES EN MARKETING\nDurée : 3 mois");
  expect(offer.values).toMatchObject({ title: "Stagiaires en Marketing", contract_type: "Stage", category_id: "k-stage" });
  expect(offer.values.description).toContain("2 postes à pourvoir");
  expect(offer.warnings).toEqual(["Ville introuvable : saisis-la."]);
  expect(parse("   \n  ")).toEqual([]);
});

test("les petites règles de lecture", () => {
  expect(smartCase("ASSISTANT DU DG")).toBe("Assistant du DG");
  expect(smartCase("CHEF DE CUISINE")).toBe("Chef de Cuisine");
  expect(smartCase("Développeur React")).toBe("Développeur React");
  expect(parseSalary("300k")).toEqual({ min: 300000, max: 300000, currency: "XAF" });
  expect(parseSalary("à négocier")).toBeNull();
  expect(parseSalary("1 200 €")).toMatchObject({ min: 1200, currency: "EUR" });
  expect(experienceLevel("10 ans minimum")).toBe("10 ans et plus");
  expect(experienceLevel("06 ans")).toBe("5 à 10 ans");
  expect(latestDate("avant le 3 janvier", today)).toBe("2027-01-03");
  expect(latestDate("31/02/2027", today)).toBeNull();
});
