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
