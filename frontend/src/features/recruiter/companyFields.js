import { countries } from "../jobs/store";

const same = (list) => Object.fromEntries(list.map((v) => [v, v]));

export const companyFields = [
  { name: "name", label: "Nom de l’entreprise", required: true, minLength: 2, maxLength: 160 },
  { name: "sector", label: "Secteur d’activité", maxLength: 120 },
  {
    name: "size",
    label: "Taille (salariés)",
    options: same(["1-10", "11-50", "51-200", "201-500", "500+"]),
    empty: "Non précisée",
  },
  { name: "country", label: "Pays", options: same(countries), initial: "Cameroun" },
  { name: "city", label: "Ville", maxLength: 80 },
  { name: "address", label: "Adresse", maxLength: 250 },
  { name: "website_url", label: "Site internet", type: "url" },
  { name: "contact_email", label: "Email public", type: "email", maxLength: 254 },
  { name: "contact_phone", label: "Téléphone public", type: "tel", maxLength: 30 },
  { name: "description", label: "Description", type: "textarea", maxLength: 5000 },
  { name: "activities", label: "Présentation des activités", type: "textarea", maxLength: 5000 },
];
