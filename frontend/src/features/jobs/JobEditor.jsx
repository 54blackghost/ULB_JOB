import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "../../components/ui/button";
import { QueryState } from "../../components/layout/Workspace";
import { useAuth } from "../../context/AuthContext";
import { fetchJobRow, saveJobWithImage, useCategories } from "../../services/jobs";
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

export const jobFields = ({ companies, categories, editing, admin, threshold, hasImage }) =>
  [
    { name: "title", label: "Intitulé du poste", required: true, minLength: 3, maxLength: 160 },
    // L'entreprise d'une offre ne change plus après sa création.
    !editing && {
      name: "company_id",
      label: "Entreprise",
      options: byId(companies),
      // L'administration peut reprendre une offre d'ailleurs, sans fiche entreprise.
      required: !admin,
      empty: admin ? "Aucune : offre reprise d’ailleurs" : companies.length > 1 ? "Choisir…" : undefined,
    },
    admin && {
      name: "company_name",
      label: "Nom de l’entreprise affiché (facultatif)",
      maxLength: 160,
      hint: "Sans fiche entreprise. Vide : « Entreprise non communiquée ».",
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
    {
      name: "experience_level",
      label: "Niveau d’expérience",
      options: same(experienceLevels),
      empty: "Non précisé",
    },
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
    {
      name: "image",
      label: "Image de l’annonce (facultatif)",
      type: "file",
      accept: "image/jpeg,image/png,image/webp",
      hint: hasImage
        ? "Une image est déjà enregistrée. Choisis-en une autre pour la remplacer."
        : "Affiche ou visuel de l’offre. JPG, PNG ou WebP, 5 Mo maximum.",
    },
    hasImage && { name: "remove_image", label: "Retirer l’image actuelle", type: "checkbox" },
    { name: "benefits", label: "Avantages (facultatif)", type: "textarea", rows: 3, maxLength: 5000 },
    { name: "is_urgent", label: "Offre urgente", type: "checkbox" },
    admin && { name: "is_featured", label: "Mettre à la une", type: "checkbox" },
    admin && { name: "premium_mode", label: "Classement Premium", options: premiumModes },
  ].filter(Boolean);

export const validateJob = (values, status) => {
  if (!values.company_id && !values.apply_instructions && !values.application_url)
    return "Sans entreprise, indique comment postuler (lien ou instructions) : personne ne recevrait les candidatures.";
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
  const { user } = useAuth();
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
          fields={jobFields({
            companies,
            categories: list,
            editing: !!id,
            admin,
            threshold,
            hasImage: !!initial?.image_url,
          })}
          initial={initial}
          actions={actionsFor(initial)}
          // En modification, l'entreprise n'est plus dans le formulaire : on garde la sienne.
          validate={(values, status) => validateJob({ company_id: initial?.company_id, ...values }, status)}
          onCancel={() => navigate(backTo)}
          onSubmit={async (values, status) => {
            const saved = await saveJobWithImage({ ...values, status }, id, user.id, initial?.image_url);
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
