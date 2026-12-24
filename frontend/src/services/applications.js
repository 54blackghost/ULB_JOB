import { supabase } from "../lib/supabase-client";
import { todayIso } from "../features/jobs/store";
import { unwrap } from "./errors";

export const applicationLabels = {
  pending: "En attente",
  reviewing: "En cours d’examen",
  shortlisted: "Présélectionné",
  accepted: "Accepté",
  rejected: "Refusé",
  withdrawn: "Retirée",
};
/** Statuts qu'un recruteur peut attribuer. */
export const recruiterStatuses = ["pending", "reviewing", "shortlisted", "accepted", "rejected"];
/** Le candidat peut se retirer tant qu'aucune décision n'est prise. */
export const canWithdraw = (status) => ["pending", "reviewing", "shortlisted"].includes(status);

export const fetchMyApplication = async (userId, jobId) =>
  unwrap(
    await supabase
      .from("applications")
      .select("id, status, created_at")
      .eq("candidate_id", userId)
      .eq("job_id", jobId)
      .maybeSingle(),
  );

export const fetchMyApplications = async (userId) =>
  unwrap(
    await supabase
      .from("applications")
      .select(
        "*, job:jobs(title, slug, status, deadline, application_url, apply_instructions, company:companies(name, logo_url))",
      )
      .eq("candidate_id", userId)
      .order("created_at", { ascending: false }),
  );

export const apply = async (userId, jobId, { cover_letter, cv_path }) =>
  unwrap(
    await supabase
      .from("applications")
      .insert({ candidate_id: userId, job_id: jobId, cover_letter, cv_path })
      .select("id")
      .single(),
  );

export const updateApplication = async (id, values) =>
  unwrap(await supabase.from("applications").update(values).eq("id", id).select("id").single());

export const fetchReceivedApplications = async (jobId) =>
  unwrap(
    await supabase
      .from("applications")
      .select(
        "*, candidate:profiles(id, first_name, last_name, professional_name, avatar_url, headline, city, country), notes:application_notes(id, body, created_at, author_id)",
      )
      .eq("job_id", jobId)
      .order("created_at", { ascending: false }),
  );

export const addNote = async (applicationId, authorId, body) =>
  unwrap(
    await supabase
      .from("application_notes")
      .insert({ application_id: applicationId, author_id: authorId, body })
      .select("id")
      .single(),
  );

export const deleteNote = async (id) =>
  unwrap(await supabase.from("application_notes").delete().eq("id", id).select("id").single());

// ---------------------------------------------------------------- tableau de bord recruteur

const countRows = async (query) => {
  const { count, error } = await query;
  if (error) throw error;
  return count ?? 0;
};

export const fetchRecruitingStats = async (companyIds) => {
  // Le filtre par entreprise exclut les candidatures que la personne a elle-même envoyées.
  const applications = () =>
    supabase
      .from("applications")
      .select("id, job:jobs!inner(company_id)", { count: "exact", head: true })
      .in("job.company_id", companyIds);
  const [published, received, pending, shortlisted, accepted] = await Promise.all(
    [
      supabase
        .from("jobs")
        .select("id", { count: "exact", head: true })
        .in("company_id", companyIds)
        .eq("status", "published")
        .or(`deadline.is.null,deadline.gte.${todayIso()}`),
      applications(),
      applications().eq("status", "pending"),
      applications().eq("status", "shortlisted"),
      applications().eq("status", "accepted"),
    ].map(countRows),
  );
  return { published, received, pending, shortlisted, accepted };
};

/** Candidatures en cours les plus récentes, avec de quoi comparer les compétences. */
export const fetchActiveApplications = async (companyIds) =>
  unwrap(
    await supabase
      .from("applications")
      .select(
        "id, status, job_id, job:jobs!inner(title, company_id, required_skills), candidate:profiles(id, first_name, last_name, professional_name, avatar_url, profile_skills(skills(name)))",
      )
      .in("job.company_id", companyIds)
      .in("status", ["pending", "reviewing", "shortlisted"])
      .order("created_at", { ascending: false })
      .limit(100),
  );
