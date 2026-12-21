import { supabase } from "../lib/supabase-client";
import { unwrap } from "./errors";

export const fetchResumes = async (userId) =>
  unwrap(
    await supabase
      .from("resumes")
      .select("id, title, updated_at")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
  );

export const fetchResume = async (id) =>
  unwrap(await supabase.from("resumes").select("id, title, content").eq("id", id).maybeSingle());

/** La base vérifie le paiement ou l'abonnement Pro avant de créer le CV. */
export const createResume = async (title, content) =>
  unwrap(await supabase.rpc("create_resume", { resume_title: title, resume_content: content }));

export const saveResume = async (id, values) =>
  unwrap(await supabase.from("resumes").update(values).eq("id", id).select("id").single());

export const deleteResume = async (id) =>
  unwrap(await supabase.from("resumes").delete().eq("id", id).select("id").single());
