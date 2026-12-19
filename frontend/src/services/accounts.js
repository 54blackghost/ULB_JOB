import { supabase } from "../lib/supabase-client";

const unwrap = ({ data, error }) => {
  if (error) throw error;
  return data;
};

export const fetchAccount = async (userId) =>
  unwrap(
    await supabase.from("user_roles").select("role, is_suspended").eq("user_id", userId).single(),
  );

export const fetchMyProfile = async (userId) =>
  unwrap(await supabase.from("profiles").select("*").eq("id", userId).single());

export const fetchMyDashboard = async () => unwrap(await supabase.rpc("get_my_dashboard"));

export const setMyAccountType = async (role) =>
  unwrap(await supabase.rpc("set_my_account_type", { new_role: role }));

export const listAccounts = async (page, search) =>
  unwrap(await supabase.rpc("admin_list_accounts", { page, search: search || null }));

export const setUserRole = async (userId, role) =>
  unwrap(await supabase.rpc("admin_set_user_role", { target_user: userId, new_role: role }));

export const setUserSuspended = async (userId, suspended) =>
  unwrap(await supabase.rpc("admin_set_user_suspended", { target_user: userId, suspended }));
