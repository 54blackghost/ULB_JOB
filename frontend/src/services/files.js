import { supabase } from "../lib/supabase-client";
import { UserError, unwrap } from "./errors";

const images = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const documents = {
  "application/pdf": "pdf",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
};

// Mêmes limites que les buckets Supabase, pour prévenir avant l'envoi.
export const fileRules = {
  avatars: { types: images, maxMb: 2, label: "JPG, PNG ou WebP, 2 Mo maximum" },
  "company-logos": { types: images, maxMb: 2, label: "JPG, PNG ou WebP, 2 Mo maximum" },
  "job-images": { types: images, maxMb: 5, label: "JPG, PNG ou WebP, 5 Mo maximum" },
  portfolio: { types: images, maxMb: 5, label: "JPG, PNG ou WebP, 5 Mo maximum" },
  cvs: { types: documents, maxMb: 5, label: "PDF, DOC ou DOCX, 5 Mo maximum" },
};

/** Envoie un fichier dans le dossier d'un membre ou d'une entreprise, et renvoie son chemin. */
export const upload = async (bucket, folder, file) => {
  const { types, maxMb, label } = fileRules[bucket];
  // Certains systèmes ne renseignent pas le type : on le déduit alors de l'extension.
  const extension = file.name.split(".").pop().toLowerCase();
  const type = file.type || Object.keys(types).find((t) => types[t] === extension);
  if (!types[type] || file.size > maxMb * 1024 * 1024)
    throw new UserError(`Fichier refusé. Formats acceptés : ${label}.`);
  const path = `${folder}/${crypto.randomUUID()}.${types[type]}`;
  unwrap(await supabase.storage.from(bucket).upload(path, new File([file], file.name, { type })));
  return path;
};

export const publicUrl = (bucket, path) =>
  supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;

// Le nettoyage d'un ancien fichier ne doit jamais faire échouer l'enregistrement.
export const removeFile = async (bucket, path) => {
  const { error } = await supabase.storage.from(bucket).remove([path]);
  if (error) console.error(error);
};

/** Supprime une image publique si elle se trouve bien dans notre stockage. */
export const removePublicFile = async (bucket, url) => {
  const path = url?.split(`/object/public/${bucket}/`)[1];
  if (path) await removeFile(bucket, path);
};

/** Remplace (ou retire, si file est null) une image publique. save(url) l'enregistre en base. */
export const replaceImage = async (bucket, folder, file, oldUrl, save) => {
  const path = file && (await upload(bucket, folder, file));
  try {
    await save(path ? publicUrl(bucket, path) : null);
  } catch (error) {
    if (path) await removeFile(bucket, path);
    throw error;
  }
  await removePublicFile(bucket, oldUrl);
};
