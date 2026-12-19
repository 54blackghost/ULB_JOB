import { supabase } from "../lib/supabase-client";
import { unwrap } from "./errors";
import { publicUrl, removeFile, removePublicFile, replaceImage, upload } from "./files";

/** Profil complet. « contact » est null si le visiteur n'a pas accès aux coordonnées. */
export const fetchFullProfile = async (userId) => {
  const own = (table, columns = "*") => supabase.from(table).select(columns).eq("user_id", userId);
  const [profile, contact, skills, experiences, education, languages, portfolios] = (
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
      own("profile_private").maybeSingle(),
      own("profile_skills", "*, skills(name)").order("created_at"),
      own("experiences").order("start_date", { ascending: false }),
      own("education").order("start_date", { ascending: false, nullsFirst: false }),
      own("profile_languages").order("language"),
      own("portfolios").order("created_at", { ascending: false }),
    ])
  ).map(unwrap);
  return {
    profile,
    contact,
    skills: skills.map(({ skills: skill, ...item }) => ({ ...item, name: skill.name })),
    experiences,
    education,
    languages,
    portfolios,
  };
};

// « .single() » transforme en erreur une modification refusée par RLS (zéro ligne).
export const updateProfile = async (userId, values) =>
  unwrap(await supabase.from("profiles").update(values).eq("id", userId).select("id").single());

export const updateContact = async (userId, values) =>
  unwrap(
    await supabase
      .from("profile_private")
      .update(values)
      .eq("user_id", userId)
      .select("user_id")
      .single(),
  );

export const recordProfileView = async (userId) =>
  unwrap(await supabase.rpc("record_profile_view", { target_profile: userId }));

// ---------------------------------------------------------------- éléments du profil

/** Ajoute ou modifie une ligne identifiée par un id (expérience, formation, portfolio). */
export const saveItem = async (table, userId, values, existing) => {
  const query = existing
    ? supabase.from(table).update(values).eq("id", existing.id)
    : supabase.from(table).insert({ ...values, user_id: userId });
  return unwrap(await query.select("id").single());
};

export const deleteItem = async (table, item) =>
  unwrap(await supabase.from(table).delete().eq("id", item.id));

export const saveLanguage = async (userId, values, existing) => {
  const query = existing
    ? supabase
        .from("profile_languages")
        .update(values)
        .eq("user_id", userId)
        .eq("language", existing.language)
    : supabase.from("profile_languages").insert({ ...values, user_id: userId });
  return unwrap(await query.select("language").single());
};

export const deleteLanguage = async (userId, item) =>
  unwrap(
    await supabase
      .from("profile_languages")
      .delete()
      .eq("user_id", userId)
      .eq("language", item.language),
  );

const findSkill = async (name) => {
  const pattern = name.replace(/[\\%_]/g, "\\$&");
  const rows = unwrap(await supabase.from("skills").select("id, name").ilike("name", pattern));
  return rows.find((s) => s.name.trim().toLowerCase() === name.toLowerCase());
};

/** Réutilise la compétence du catalogue commun, ou l'y ajoute. */
const findOrCreateSkill = async (name) => {
  const found = await findSkill(name);
  if (found) return found.id;
  const { data, error } = await supabase.from("skills").insert({ name }).select("id").single();
  if (!error) return data.id;
  // Ajoutée au même moment par un autre membre.
  const other = error.code === "23505" && (await findSkill(name));
  if (other) return other.id;
  throw error;
};

export const saveSkill = async (userId, { name, ...values }, existing) => {
  const row = { ...values, skill_id: await findOrCreateSkill(name) };
  const query = existing
    ? supabase
        .from("profile_skills")
        .update(row)
        .eq("user_id", userId)
        .eq("skill_id", existing.skill_id)
    : supabase.from("profile_skills").insert({ ...row, user_id: userId });
  return unwrap(await query.select("skill_id").single());
};

export const deleteSkill = async (userId, item) =>
  unwrap(
    await supabase
      .from("profile_skills")
      .delete()
      .eq("user_id", userId)
      .eq("skill_id", item.skill_id),
  );

// ---------------------------------------------------------------- fichiers

export const changeAvatar = (userId, file, oldUrl) =>
  replaceImage("avatars", userId, file, oldUrl, (url) =>
    updateProfile(userId, { avatar_url: url }),
  );

export const changeCv = async (userId, file, oldPath) => {
  const path = file ? await upload("cvs", userId, file) : null;
  try {
    await updateContact(userId, { cv_path: path });
  } catch (error) {
    if (path) await removeFile("cvs", path);
    throw error;
  }
  if (!oldPath) return;
  // Un CV déjà joint à une candidature doit rester lisible par le recruteur.
  const { count, error } = await supabase
    .from("applications")
    .select("id", { count: "exact", head: true })
    .eq("cv_path", oldPath);
  if (!error && count === 0) await removeFile("cvs", oldPath);
};

/** Lien temporaire (60 secondes) vers un CV privé. */
export const cvLink = async (path) =>
  unwrap(await supabase.storage.from("cvs").createSignedUrl(path, 60)).signedUrl;

export const savePortfolio = async (userId, { image, ...values }, existing) => {
  const path = image && (await upload("portfolio", userId, image));
  try {
    if (path) values.image_url = publicUrl("portfolio", path);
    await saveItem("portfolios", userId, values, existing);
  } catch (error) {
    if (path) await removeFile("portfolio", path);
    throw error;
  }
  if (path) await removePublicFile("portfolio", existing?.image_url);
};

export const deletePortfolio = async (item) => {
  await deleteItem("portfolios", item);
  await removePublicFile("portfolio", item.image_url);
};
