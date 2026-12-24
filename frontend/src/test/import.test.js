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
const companies = [{ id: "c1", name: "KOLA technologies" }];
const parse = (text) => parseAnnouncement(text, { categories, companies, today });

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

test("dans l'annonce FNE, seuls le contrat et l'entreprise sont signalés", () => {
  for (const { warnings, values } of parse(fne)) {
    expect(warnings).toEqual([
      "Type de contrat absent de l’annonce : CDI par défaut, à vérifier.",
      "Entreprise non citée : l’offre affichera « Entreprise non communiquée ».",
    ]);
    expect(values).toMatchObject({ company_id: "", company_name: null, is_urgent: false });
  }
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
Entreprise : Kola Technologies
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
    company_id: "c1",
    company_name: null,
  });
  expect(offer.values.apply_instructions).toMatch(/^Envoyer CV/);
});

test("un stage va dans la catégorie Stage, et ce qui manque est signalé", () => {
  const [offer] = parse("👤 02 STAGIAIRES EN MARKETING\nDurée : 3 mois");
  expect(offer.values).toMatchObject({ title: "Stagiaires en Marketing", contract_type: "Stage", category_id: "k-stage" });
  expect(offer.values.description).toContain("2 postes à pourvoir");
  expect(offer.warnings).toEqual([
    "Ville introuvable : saisis-la.",
    "Pays absent de l’annonce : Cameroun par défaut, à vérifier.",
    "Entreprise non citée : l’offre affichera « Entreprise non communiquée ».",
  ]);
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

// Publication LinkedIn en anglais (adresses remplacées par des exemples).
const ey = `EY is Hiring | Cybersecurity Professionals

We’re urgently looking for Cybersecurity professionals with 5+ years of experience I n the Information Security (InfoSec) domain.

*Key requirements:*
* Hands-on experience in conducting Information Security assessments and audits.
* Strong hands-on experience with *ISO 27001, ISMS, NIST* and other relevant security frameworks and standards.
* Practical exposure to compliance, risk assessments, and security governance.

If you or someone in your network fits the requirement, we’d love to connect!

Feel free to reach out to us - recruteur.un@example.com
recruteur.deux@example.com`;

test("une publication anglaise « X is Hiring » donne l'entreprise, le poste et les exigences", () => {
  const [offer] = parse(ey);
  expect(offer.values).toMatchObject({
    title: "Cybersecurity Professionals",
    company_id: "",
    company_name: "EY",
    sector: "Informatique et numérique",
    experience_level: "5 à 10 ans",
    contact_email: "recruteur.un@example.com",
    is_urgent: true,
    requirements: [
      "Hands-on experience in conducting Information Security assessments and audits.",
      "Strong hands-on experience with ISO 27001, ISMS, NIST and other relevant security frameworks and standards.",
      "Practical exposure to compliance, risk assessments, and security governance.",
    ],
  });
  expect(offer.values.apply_instructions).toBe(
    "Feel free to reach out to us - recruteur.un@example.com\nrecruteur.deux@example.com",
  );
  expect(offer.values.description).toContain("We’re urgently looking for Cybersecurity professionals");
  expect(offer.values.description).not.toMatch(/\*|reach out/);
  expect(offer.warnings).toEqual([
    "Intitulé déduit de la phrase d’accroche : vérifie-le.",
    "Ville introuvable : saisis-la.",
    "Pays absent de l’annonce : Cameroun par défaut, à vérifier.",
    "Type de contrat absent de l’annonce : CDI par défaut, à vérifier.",
    "« EY » n’est pas dans tes entreprises : son nom sera affiché seul, sans fiche.",
  ]);
});

// Texte public de la publication LinkedIn du PAM (WFP).
const wfp = `Are you a Microsoft 365 specialist who enjoys solving problems and helping people work better together?

Join WFP's Technology Division and help keep the digital tools our colleagues rely on every day running smoothly, securely and effectively. 

💼 Consultant | Level I
📍 Remote
🔗 Apply by January 19, 2027: https://lnkd.in/eUX4pjuu`;

test("une accroche « Are you a… ? » donne un poste à distance avec son lien et sa date", () => {
  const [offer] = parse(wfp);
  expect(offer.values).toMatchObject({
    title: "Microsoft 365 specialist",
    company_name: "WFP",
    sector: "Informatique et numérique",
    contract_type: "Mission",
    category_id: "k-emploi",
    location_type: "À distance",
    city: "À distance",
    deadline: "2027-01-19",
    application_url: "https://lnkd.in/eUX4pjuu",
    apply_instructions: "Apply by January 19, 2027: https://lnkd.in/eUX4pjuu",
    experience_level: null,
    short_description: "Microsoft 365 specialist en télétravail",
  });
  expect(offer.values.description).toMatch(/^Are you a Microsoft 365 specialist/);
});

test("un lien seul n'est pas lisible : il faut coller le texte", () => {
  expect(parse("https://www.linkedin.com/posts/are-you-a-microsoft-365-specialist-share-7541770522150342656")).toEqual([]);
});
