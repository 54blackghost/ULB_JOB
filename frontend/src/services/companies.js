import { useQuery } from "@tanstack/react-query";
import { supabase } from "../lib/supabase-client";
import { unwrap } from "./errors";
import { replaceImage } from "./files";

/** Entreprises dont l'utilisateur est membre, avec son rôle dans chacune. */
export const useMyCompanies = (userId) =>
  useQuery({
    queryKey: ["companies", "mine", userId],
    queryFn: async () => {
      const rows = unwrap(
        await supabase
          .from("company_members")
          .select("role, company:companies(*)")
          .eq("user_id", userId)
          .order("created_at"),
      );
      return rows.map(({ role, company }) => ({ ...company, memberRole: role }));
    },
  });

export const canEditCompany = (company) => ["owner", "manager"].includes(company.memberRole);

export const fetchCompany = async (column, value) =>
  unwrap(await supabase.from("companies").select("*").eq(column, value).maybeSingle());

export const listCompanies = async (search, from, to) => {
  let query = supabase.from("companies").select("*", { count: "exact" }).order("name").order("id");
  if (search) query = query.ilike("name", `%${search.replace(/[\\%_*]/g, " ").trim()}%`);
  const { data, error, count } = await query.range(from, to);
  if (error) throw error;
  return { rows: data, count };
};

export const saveCompany = async (values, existing) => {
  const query = existing
    ? supabase.from("companies").update(values).eq("id", existing.id)
    : supabase.from("companies").insert(values);
  return unwrap(await query.select("*").single());
};

export const deleteCompany = async (item) =>
  unwrap(await supabase.from("companies").delete().eq("id", item.id).select("id").single());

export const changeLogo = (company, file) =>
  replaceImage("company-logos", company.id, file, company.logo_url, (url) =>
    saveCompany({ logo_url: url }, company),
  );

// ---------------------------------------------------------------- équipe (supabase/02_equipe_entreprise.sql)

export const memberLabels = { recruiter: "Recruteur", manager: "Gestionnaire", owner: "Propriétaire" };

export const fetchTeam = async (companyId) =>
  unwrap(await supabase.rpc("get_company_team", { target_company: companyId }));

export const addTeamMember = async (companyId, email, role) =>
  unwrap(
    await supabase.rpc("add_company_member", {
      target_company: companyId,
      member_email: email,
      member_role: role,
    }),
  );

export const setMemberRole = async (companyId, userId, role) =>
  unwrap(
    await supabase
      .from("company_members")
      .update({ role })
      .eq("company_id", companyId)
      .eq("user_id", userId)
      .select("user_id")
      .single(),
  );

export const removeTeamMember = async (companyId, userId) =>
  unwrap(
    await supabase.from("company_members").delete().eq("company_id", companyId).eq("user_id", userId),
  );
