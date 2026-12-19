import { supabase } from "../lib/supabase-client";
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
        "*, job:jobs(title, slug, status, deadline, application_url, company:companies(name, logo_url))",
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
