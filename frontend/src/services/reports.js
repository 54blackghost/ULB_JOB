import { supabase } from "../lib/supabase-client";
import { displayName } from "../features/profile/fields";
import { unwrap } from "./errors";

export const reportStatuses = { open: "À traiter", resolved: "Résolus", dismissed: "Rejetés" };

/** targetType : job, company ou profile. */
export const sendReport = async (targetType, targetId, values) =>
  unwrap(
    await supabase
      .from("reports")
      .insert({ target_type: targetType, target_id: targetId, ...values }),
  );

export const setReportStatus = async (id, status) =>
  unwrap(await supabase.from("reports").update({ status }).eq("id", id).select("id").single());

// Comment retrouver et afficher l'élément visé par un signalement.
const targets = {
  job: {
    table: "jobs",
    columns: "id, title, slug, status",
    read: (r) => ({ label: r.title, link: `/jobs/${r.slug}`, suspended: r.status === "suspended" }),
  },
  company: {
    table: "companies",
    columns: "id, name, slug, is_suspended",
    read: (r) => ({ label: r.name, link: `/companies/${r.slug}`, suspended: r.is_suspended }),
  },
  profile: {
    table: "profiles",
    columns: "id, first_name, last_name, professional_name",
    read: (r) => ({ label: displayName(r), link: `/profiles/${r.id}` }),
  },
};

export const listReports = async (status, from, to) => {
  const { data, error, count } = await supabase
    .from("reports")
    .select("*", { count: "exact" })
    .eq("status", status)
    .order("created_at", { ascending: false })
    .order("id")
    .range(from, to);
  // Page vidée par le traitement des derniers signalements.
  if (error?.code === "PGRST103") return { rows: [], count: 0 };
  if (error) throw error;
  const found = {};
  await Promise.all(
    Object.entries(targets).map(async ([type, { table, columns, read }]) => {
      const ids = data.filter((r) => r.target_type === type).map((r) => r.target_id);
      if (!ids.length) return;
      for (const row of unwrap(await supabase.from(table).select(columns).in("id", ids)))
        found[row.id] = read(row);
    }),
  );
  // target est absent si l'élément a été supprimé depuis.
  return { rows: data.map((r) => ({ ...r, target: found[r.target_id] })), count };
};
