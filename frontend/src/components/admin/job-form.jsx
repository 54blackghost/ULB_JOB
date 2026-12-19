import { Link, useNavigate, useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Eye, Send, Save } from "lucide-react";
import { Button } from "../../components/ui/button";
import { JobCard } from "../../components/jobs/JobCard";
import {
  dataService,
  useData,
  slugify,
  countries,
  contracts,
} from "../../features/jobs/store";
import { AdminLayout } from "../../components/admin/admin-layout";
import { jobSchema } from "../../components/admin/job-schema";
import { emptyForm } from "../../components/admin/job-schema";

export function JobForm() {
  const { id } = useParams();
  const { data, ready } = useData();
  const navigate = useNavigate();
  const existing = data.jobs.find((j) => j.id === id);
  const [preview, setPreview] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm({ resolver: zodResolver(jobSchema), defaultValues: emptyForm });
  useEffect(() => {
    if (ready && existing)
      reset({
        ...emptyForm,
        ...existing,
        responsibilities: existing.responsibilities.join("\n"),
        requirements: existing.requirements.join("\n"),
        salaryMin: existing.salaryMin?.toString() || "",
        salaryMax: existing.salaryMax?.toString() || "",
        benefits: existing.benefits || "",
        address: existing.address || "",
      });
  }, [ready, existing, reset]);
  const values = watch();
  const makeJob = (v, status) => {
    const today = new Date().toISOString();
    const jobId = existing?.id || crypto.randomUUID();
    return {
      ...v,
      id: jobId,
      slug: existing?.slug || `${slugify(v.title)}-${jobId.slice(0, 6)}`,
      responsibilities: v.responsibilities.split("\n").filter(Boolean),
      requirements: v.requirements.split("\n").filter(Boolean),
      salaryMin: v.salaryMin ? Number(v.salaryMin) : undefined,
      salaryMax: v.salaryMax ? Number(v.salaryMax) : undefined,
      status,
      createdAt: existing?.createdAt || today,
      updatedAt: today,
    };
  };
  const save = (status) =>
    handleSubmit((v) => {
      if (status === "published" && !v.applicationUrl) {
        toast.error("Renseignez le lien externe de candidature avant de publier.");
        return;
      }
      if (
        status === "published" &&
        v.deadline &&
        v.deadline < new Date().toISOString().slice(0, 10)
      ) {
        toast.error(
          "La date limite est dépassée. Choisissez une date future ou enregistrez un brouillon.",
        );
        return;
      }
      try {
        dataService.saveJob(makeJob(v, status));
        toast.success(
          status === "draft" ? "Brouillon enregistré." : "Offre publiée dans la démonstration.",
        );
        navigate("/admin/jobs");
      } catch {
        toast.error("L’offre n’a pas pu être enregistrée.");
      }
    })();
  const input = (key, label, type = "text", required = false) => (
    <div key={key}>
      <label className="form-label" htmlFor={key}>
        {label}
        {required ? " *" : ""}
      </label>
      <input
        id={key}
        className="field"
        type={type}
        {...register(key)}
        aria-invalid={!!errors[key]}
      />
      {errors[key] && <p className="form-error">{errors[key]?.message}</p>}
    </div>
  );
  const textarea = (
    key,
    label,
    rows = 4,
  ) => (
    <div className="sm:col-span-2" key={key}>
      <label className="form-label" htmlFor={key}>
        {label}
      </label>
      <textarea
        id={key}
        className="field"
        rows={rows}
        {...register(key)}
        aria-invalid={!!errors[key]}
      />
      {errors[key] && <p className="form-error">{errors[key]?.message}</p>}
    </div>
  );
  const select = (key, label, options) => (
    <div key={key}>
      <label className="form-label" htmlFor={key}>
        {label}
      </label>
      <select id={key} className="field" {...register(key)}>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </div>
  );
  if (id && ready && !existing)
    return (
      <AdminLayout demo title="Offre introuvable">
        <Button asChild>
          <Link to="/admin/jobs">Retour aux offres</Link>
        </Button>
      </AdminLayout>
    );
  return (
    <AdminLayout
      demo
      title={id ? "Modifier l’offre" : "Ajouter une offre"}
      action={
        <Button variant="outline" onClick={() => setPreview(!preview)}>
          <Eye />
          {preview ? "Fermer l’aperçu" : "Prévisualiser"}
        </Button>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save("published");
        }}
        noValidate
      >
        <section className="form-section">
          <h2>Informations générales</h2>
          <div className="form-grid">
            {input("title", "Intitulé du poste", "text", true)}
            <div>
              <label className="form-label" htmlFor="companyName">
                Entreprise ou organisme *
              </label>
              <input
                id="companyName"
                className="field"
                list="companies"
                {...register("companyName")}
              />
              <datalist id="companies">
                {data.companies.map((c) => (
                  <option key={c.id} value={c.name} />
                ))}
              </datalist>
              {errors.companyName && <p className="form-error">{errors.companyName.message}</p>}
            </div>
            {input("companyLogo", "URL du logo (facultatif)", "url")}
            {select(
              "category",
              "Catégorie",
              data.categories.map((c) => c.name),
            )}
            {textarea("shortDescription", "Description courte *", 2)}
            {textarea("description", "Description complète *", 6)}
            {textarea("responsibilities", "Missions (une par ligne)")}
            {textarea("requirements", "Compétences et profil recherché (un élément par ligne)")}
            {textarea("benefits", "Avantages (facultatif)", 3)}
          </div>
        </section>
        <section className="form-section">
          <h2>Localisation</h2>
          <div className="form-grid">
            {select("country", "Pays *", countries)}
            {input("city", "Ville", "text", true)}
            {input("address", "Adresse (facultatif)")}
            {select("locationType", "Mode de travail", ["Sur site", "À distance", "Hybride"])}
          </div>
        </section>
        <section className="form-section">
          <h2>Contrat & rémunération</h2>
          <div className="form-grid">
            {select("contractType", "Type de contrat", contracts)}
            {select("experienceLevel", "Niveau d’expérience", [
              "Débutant / 0 à 2 ans",
              "2 à 5 ans",
              "5 à 10 ans",
              "10 ans et plus",
              "Tous niveaux",
            ])}
            {input("salaryMin", "Salaire minimum (facultatif)", "number")}
            {input("salaryMax", "Salaire maximum (facultatif)", "number")}
            {select("currency", "Devise", ["XAF", "XOF", "EUR", "USD", "KES", "GHS", "NGN", "ZAR"])}
          </div>
        </section>
        <section className="form-section">
          <h2>Candidature</h2>
          <div className="form-grid">
            {input("applicationUrl", "URL externe de candidature", "url")}
            {input("contactEmail", "Email de contact (facultatif)", "email")}
            {input("deadline", "Date limite de candidature", "date")}
          </div>
        </section>
        <section className="form-section">
          <h2>Publication</h2>
          <div className="form-grid">
            {input("publishedAt", "Date de publication", "date", true)}
            <div className="flex flex-wrap items-center gap-6">
              <label className="text-sm flex items-center gap-2">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-primary"
                  {...register("isFeatured")}
                />
                Mettre à la une
              </label>
              <label className="text-sm flex items-center gap-2">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-primary"
                  {...register("isUrgent")}
                />
                Offre urgente
              </label>
            </div>
          </div>
        </section>
        {preview && (
          <section className="form-section">
            <h2>Prévisualisation non enregistrée</h2>
            <div className="max-w-md">
              <JobCard job={makeJob(values, "draft")} />
            </div>
            <p className="mt-4 text-sm whitespace-pre-line">{values.description}</p>
          </section>
        )}
        <div className="flex flex-wrap justify-end gap-3 py-7">
          <Button asChild variant="outline">
            <Link to="/admin/jobs">Annuler</Link>
          </Button>
          <Button type="button" variant="secondary" onClick={() => save("draft")}>
            <Save />
            Enregistrer comme brouillon
          </Button>
          <Button type="submit">
            <Send />
            Publier l’offre
          </Button>
        </div>
      </form>
    </AdminLayout>
  );
}

export default JobForm;
