import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "../../components/ui/button";
import { QueryState } from "../../components/layout/Workspace";
import { fetchJobRow, saveJob, useCategories } from "../../services/jobs";
import { price } from "../../services/billing";
import { usePremiumThreshold } from "../../services/site";
import { EntityForm } from "../profile/EntityForm";
import {
  contracts,
  countries,
  currencies,
  experienceLevels,
  locationTypes,
  sectors,
  todayIso,
} from "./store";

const same = (list) => Object.fromEntries(list.map((v) => [v, v]));
const byId = (rows) => Object.fromEntries(rows.map((r) => [r.id, r.name]));

const premiumModes = {
  auto: "Automatique, selon le salaire",
  basic: "Toujours une offre de base",
  premium: "Toujours Premium",
};

export const jobFields = ({ companies, categories, editing, admin, threshold }) =>
  [
    { name: "title", label: "Intitulé du poste", required: true, minLength: 3, maxLength: 160 },
    // L'entreprise d'une offre ne change plus après sa création.
    !editing && {
      name: "company_id",
      label: "Entreprise",
      options: byId(companies),
      required: true,
      empty: companies.length > 1 ? "Choisir…" : undefined,
    },
    {
      name: "category_id",
      label: "Catégorie",
      options: byId(categories),
      required: true,
      empty: "Choisir…",
    },
    {
      name: "sector",
      label: "Domaine d’activité",
      options: same(sectors),
      required: true,
      empty: "Choisir…",
      hint: "Les abonnés de ce domaine sont prévenus à la publication.",
    },
    { name: "contract_type", label: "Type de contrat", options: same(contracts) },
    { name: "location_type", label: "Mode de travail", options: same(locationTypes) },
    { name: "country", label: "Pays", options: same(countries) },
    { name: "city", label: "Ville", required: true, maxLength: 80 },
    { name: "address", label: "Adresse (facultatif)", maxLength: 250 },
    { name: "experience_level", label: "Niveau d’expérience", options: same(experienceLevels) },
    { name: "salary_min", label: "Salaire mensuel minimum (facultatif)", type: "number", min: 0, step: "any" },
    {
      name: "salary_max",
      label: "Salaire mensuel maximum (facultatif)",
      type: "number",
      min: 0,
      step: "any",
      hint: threshold
        ? `À partir de ${price(threshold)}, l’offre devient Premium : elle s’ouvre aux abonnés Pro et aux abonnés Starter de ce domaine.`
        : undefined,
    },
    { name: "currency", label: "Devise", options: same(currencies) },
    { name: "deadline", label: "Date limite de candidature (facultatif)", type: "date" },
    { name: "contact_email", label: "Email de contact public (facultatif)", type: "email", maxLength: 254 },
    {
      name: "application_url",
      label: "Lien externe de candidature (facultatif)",
      type: "url",
      hint: "Laisse vide pour recevoir les candidatures sur ULB JOB.",
    },
    {
      name: "apply_instructions",
      label: "Comment postuler (offre externe, facultatif)",
      type: "textarea",
      rows: 4,
      maxLength: 3000,
      hint: "Rempli, ce texte remplace la candidature sur ULB JOB : dépôt de dossier, email, adresse…",
    },
    {
      name: "short_description",
      label: "Description courte",
      type: "textarea",
      rows: 2,
      required: true,
      minLength: 10,
      maxLength: 400,
    },
    {
      name: "description",
      label: "Description complète",
      type: "textarea",
      rows: 8,
      required: true,
      minLength: 20,
      maxLength: 20000,
    },
    { name: "responsibilities", label: "Missions", type: "list", hint: "Une mission par ligne." },
    { name: "requirements", label: "Qualifications requises", type: "list", hint: "Une par ligne." },
    {
      name: "required_skills",
      label: "Compétences recherchées",
      type: "list",
      hint: "Une par ligne. Les abonnés qui ont ces compétences sont prévenus à la publication.",
    },
    { name: "benefits", label: "Avantages (facultatif)", type: "textarea", rows: 3, maxLength: 5000 },
    { name: "is_urgent", label: "Offre urgente", type: "checkbox" },
    admin && { name: "is_featured", label: "Mettre à la une", type: "checkbox" },
    admin && { name: "premium_mode", label: "Classement Premium", options: premiumModes },
  ].filter(Boolean);

export const validateJob = (values, status) => {
  if (values.salary_min !== null && values.salary_max !== null && values.salary_max < values.salary_min)
    return "Le salaire maximum doit être supérieur ou égal au minimum.";
  if (status === "published" && values.deadline && values.deadline < todayIso())
    return "La date limite est dépassée. Choisis une date future ou enregistre un brouillon.";
  return "";
};

const actionsFor = (job) =>
  job?.status === "suspended"
    ? [{ value: "suspended", label: "Enregistrer" }]
    : [
        { value: "published", label: job?.status === "published" ? "Enregistrer" : "Publier l’offre" },
        { value: "draft", label: "Enregistrer comme brouillon" },
      ];

/** Création ou modification d'une offre, partagée par l'administration et les recruteurs. */
export const JobEditor = ({ companies, admin = false, backTo }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const categories = useCategories();
  const threshold = usePremiumThreshold().data;
  const job = useQuery({
    queryKey: ["jobs", "row", id],
    queryFn: () => fetchJobRow(id),
    enabled: !!id,
    // Ne jamais remplir le formulaire avec une ancienne version.
    gcTime: 0,
    refetchOnWindowFocus: false,
  });

  const form = (initial) => (
    <QueryState query={categories}>
      {(list) => (
        <EntityForm
          id="job"
          fields={jobFields({ companies, categories: list, editing: !!id, admin, threshold })}
          initial={initial}
          actions={actionsFor(initial)}
          validate={validateJob}
          onCancel={() => navigate(backTo)}
          onSubmit={async (values, status) => {
            const saved = await saveJob({ ...values, status }, id);
            await Promise.all([
              queryClient.invalidateQueries({ queryKey: ["jobs"] }),
              queryClient.invalidateQueries({ queryKey: ["public"] }),
            ]);
            toast.success(status === "published" ? "Offre publiée." : "Offre enregistrée.", {
              action: { label: "Voir", onClick: () => navigate(`/jobs/${saved.slug}`) },
            });
            navigate(backTo);
          }}
        />
      )}
    </QueryState>
  );

  if (!id) return form();
  return (
    <QueryState query={job}>
      {(row) =>
        row ? (
          form(row)
        ) : (
          <div className="empty-state">
            <p className="mb-4">Offre introuvable.</p>
            <Button asChild>
              <Link to={backTo}>Retour aux offres</Link>
            </Button>
          </div>
        )
      }
    </QueryState>
  );
};
