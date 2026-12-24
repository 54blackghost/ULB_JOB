import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase-client";
import { todayIso } from "../features/jobs/store";
import { unwrap } from "./errors";
import { publicUrl, removeFile, removePublicFile, upload } from "./files";

export const jobColumns =
  "*, company:companies(id, name, slug, logo_url, is_verified), category:job_categories!inner(name)";

/** Convertit une ligne de la base vers la forme utilisée par les composants d'offres. */
export const toJob = (row) => ({
  id: row.id,
  slug: row.slug,
  title: row.title,
  companyId: row.company_id,
  companyName:
    row.company?.name ??
    (row.company_id ? "Entreprise indisponible" : (row.company_name ?? "Entreprise non communiquée")),
  companySlug: row.company?.slug,
  companyLogo: row.company?.logo_url,
  companyVerified: row.company?.is_verified ?? false,
  category: row.category?.name,
  country: row.country,
  city: row.city,
  address: row.address,
  locationType: row.location_type,
  contractType: row.contract_type,
  experienceLevel: row.experience_level,
  shortDescription: row.short_description,
  description: row.description,
  responsibilities: row.responsibilities,
  requirements: row.requirements,
  requiredSkills: row.required_skills,
  benefits: row.benefits,
  salaryMin: row.salary_min,
  salaryMax: row.salary_max,
  currency: row.currency,
  applicationUrl: row.application_url,
  applyInstructions: row.apply_instructions ?? null,
  imageUrl: row.image_url ?? null,
  contactEmail: row.contact_email,
  deadline: row.deadline,
  status: row.status,
  isFeatured: row.is_featured,
  isPremium: row.is_premium ?? false,
  premiumMode: row.premium_mode,
  sector: row.sector,
  isUrgent: row.is_urgent,
  publishedAt: row.published_at?.slice(0, 10) ?? null,
  createdBy: row.created_by,
  applicationsCount: row.applications?.[0]?.count ?? 0,
});

const page = async (query, number, size) => {
  const { data, error, count } = await query.range((number - 1) * size, number * size - 1);
  // Page devenue trop grande après un changement : équivaut à une page vide.
  if (error?.code === "PGRST103") return { jobs: [], count: 0 };
  if (error) throw error;
  return { jobs: data.map(toJob), count };
};

// Caractères ayant un sens dans un filtre PostgREST.
const cleanSearch = (value = "") => value.replace(/["\\(),*%{}]/g, " ").replace(/\s+/g, " ").trim();
const notExpired = () => `deadline.is.null,deadline.gte.${todayIso()}`;

// Les compétences sont comparées à l'identique : on essaie les écritures courantes.
const spellings = (text) => {
  const lower = text.toLowerCase();
  return [...new Set([text, lower, lower[0].toUpperCase() + lower.slice(1), text.toUpperCase()])];
};

const searchFilter = async (text) => {
  const { data } = await supabase.from("companies").select("id").ilike("name", `%${text}%`).limit(50);
  return [
    `search_vector.wfts(french)."${text}"`,
    `title.ilike."*${text}*"`,
    ...spellings(text).map((s) => `required_skills.cs.{"${s}"}`),
    ...(data?.length ? [`company_id.in.(${data.map((c) => c.id).join(",")})`] : []),
  ].join(",");
};

/** Offres publiées et encore ouvertes, filtrées et paginées par la base. */
export const listPublicJobs = async (filters = {}, number = 1, size = 6) => {
  let query = supabase
    .from("jobs")
    .select(jobColumns, { count: "exact" })
    .eq("status", "published")
    .or(notExpired());
  const text = cleanSearch(filters.query);
  const city = cleanSearch(filters.city);
  if (text) query = query.or(await searchFilter(text));
  if (city) query = query.ilike("city", `%${city}%`);
  if (filters.country) query = query.eq("country", filters.country);
  if (filters.category) query = query.eq("category.name", filters.category);
  if (filters.contract) query = query.eq("contract_type", filters.contract);
  if (filters.remote) query = query.eq("location_type", "À distance");
  if (filters.companyId) query = query.eq("company_id", filters.companyId);
  if (filters.featured) query = query.eq("is_featured", true);
  if (filters.days)
    query = query.gte(
      "published_at",
      new Date(Date.now() - Number(filters.days) * 86_400_000).toISOString(),
    );
  if (filters.sort === "relevance") query = query.order("is_featured", { ascending: false });
  return page(query.order("published_at", { ascending: false }).order("id"), number, size);
};

/** Offres ouvertes demandant une compétence du candidat, sans celles où il a déjà postulé. */
export const fetchRecommendedJobs = async (userId, size = 3) => {
  const [skills, applied] = (
    await Promise.all([
      supabase.from("profile_skills").select("skills(name)").eq("user_id", userId),
      supabase.from("applications").select("job_id").eq("candidate_id", userId),
    ])
  ).map(unwrap);
  const names = skills.map((s) => cleanSearch(s.skills.name)).filter(Boolean);
  if (!names.length) return [];
  const wanted = names.flatMap(spellings).map((s) => `"${s}"`);
  let query = supabase
    .from("jobs")
    .select(jobColumns)
    .eq("status", "published")
    .or(notExpired())
    .filter("required_skills", "ov", `{${wanted.join(",")}}`);
  if (applied.length) query = query.not("id", "in", `(${applied.map((a) => a.job_id).join(",")})`);
  return unwrap(await query.order("published_at", { ascending: false }).limit(size)).map(toJob);
};

// La clé contient le membre : les offres visibles dépendent de son abonnement.
export const usePublicJobs = (filters, number, size) => {
  const { user, ready } = useAuth();
  return useQuery({
    queryKey: ["jobs", "public", user?.id ?? "anon", filters, number, size],
    queryFn: () => listPublicJobs(filters, number, size),
    enabled: ready,
    placeholderData: keepPreviousData,
  });
};

/**
 * Aperçu des offres Premium que le visiteur ne peut pas ouvrir : titre, lieu et contrat.
 * La base ne transmet rien d'autre, et renvoie seulement les offres que la formule n'ouvre pas.
 */
export const useLockedJobs = (filters = {}, size = 3, enabled = true) => {
  const { user, ready } = useAuth();
  return useQuery({
    queryKey: ["jobs", "locked", user?.id ?? "anon", filters, size],
    enabled: ready && enabled,
    queryFn: async () =>
      unwrap(
        await supabase.rpc("get_locked_jobs", {
          job_slug: filters.slug || null,
          search: filters.query?.trim() || null,
          in_country: filters.country || null,
          in_city: filters.city?.trim() || null,
          in_category: filters.category || null,
          in_contract: filters.contract || null,
          only_remote: !!filters.remote,
          since_days: filters.days ? Number(filters.days) : null,
          max_rows: size,
        }),
      ) ?? [],
  });
};

export const fetchJobBySlug = async (slug) => {
  const row = unwrap(
    await supabase.from("jobs").select(jobColumns).eq("slug", slug).maybeSingle(),
  );
  return row && toJob(row);
};

/** Ligne brute, pour le formulaire de modification. */
export const fetchJobRow = async (id) =>
  unwrap(await supabase.from("jobs").select("*").eq("id", id).maybeSingle());

/** Offres à gérer (recruteur : celles de ses entreprises ; admin : toutes). */
export const listManagedJobs = async ({ companyIds, search, status }, number, size) => {
  let query = supabase
    .from("jobs")
    .select(`${jobColumns}, applications(count)`, { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id");
  if (companyIds) query = query.in("company_id", companyIds);
  const text = cleanSearch(search);
  if (text) query = query.ilike("title", `%${text}%`);
  if (status === "expired") query = query.eq("status", "published").lt("deadline", todayIso());
  else if (status === "published") query = query.eq("status", "published").or(notExpired());
  else if (status) query = query.eq("status", status);
  return page(query, number, size);
};

export const saveJob = async (values, id) => {
  const query = id
    ? supabase.from("jobs").update(values).eq("id", id)
    : supabase.from("jobs").insert(values);
  return unwrap(await query.select("id, slug").single());
};

/**
 * Enregistre une offre et son image : « image » est un fichier choisi,
 * « remove_image » retire l'image actuelle. L'ancienne image est ensuite effacée.
 */
export const saveJobWithImage = async ({ image, remove_image, ...values }, id, userId, oldUrl) => {
  const path = image && (await upload("job-images", userId, image));
  if (path) values.image_url = publicUrl("job-images", path);
  else if (remove_image) values.image_url = null;
  let saved;
  try {
    saved = await saveJob(values, id);
  } catch (error) {
    if (path) await removeFile("job-images", path);
    throw error;
  }
  if ((path || remove_image) && oldUrl) await removePublicFile("job-images", oldUrl);
  return saved;
};

export const deleteJob = async (id) =>
  unwrap(await supabase.from("jobs").delete().eq("id", id).select("id").single());

// ---------------------------------------------------------------- catégories

export const categoriesKey = ["public", "categories"];

/** Catégories avec leur nombre d'offres ouvertes. */
export const useCategories = () =>
  useQuery({
    queryKey: categoriesKey,
    staleTime: 60_000,
    queryFn: async () => {
      const rows = unwrap(
        await supabase
          .from("job_categories")
          .select("id, name, position, jobs(count)")
          .eq("jobs.status", "published")
          .or(notExpired(), { referencedTable: "jobs" })
          .order("position")
          .order("name"),
      );
      return rows.map(({ jobs, ...c }) => ({ ...c, count: jobs?.[0]?.count ?? 0 }));
    },
  });

export const saveCategory = async (values, existing) => {
  const query = existing
    ? supabase.from("job_categories").update(values).eq("id", existing.id)
    : supabase.from("job_categories").insert(values);
  return unwrap(await query.select("id").single());
};

export const deleteCategory = async (item) =>
  unwrap(await supabase.from("job_categories").delete().eq("id", item.id).select("id").single());

// ---------------------------------------------------------------- favoris

export const fetchSavedJobs = async (userId) => {
  const rows = unwrap(
    await supabase
      .from("saved_jobs")
      .select(`job_id, job:jobs(${jobColumns})`)
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
  );
  // job est null quand l'offre n'est plus visible (archivée, suspendue...).
  return rows.map((r) => ({ jobId: r.job_id, job: r.job && toJob(r.job) }));
};

export const isJobSaved = async (userId, jobId) =>
  !!unwrap(
    await supabase
      .from("saved_jobs")
      .select("job_id")
      .eq("user_id", userId)
      .eq("job_id", jobId)
      .maybeSingle(),
  );

export const setJobSaved = async (userId, jobId, saved) =>
  unwrap(
    saved
      ? await supabase.from("saved_jobs").insert({ user_id: userId, job_id: jobId })
      : await supabase.from("saved_jobs").delete().eq("user_id", userId).eq("job_id", jobId),
  );
