import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { roles } from './roles';
export const listAccounts = createServerFn({method: 'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({page: z.number().int().min(1)})).handler(async ({context, data}) => {
  const {data: allowed, error} = await context.supabase.rpc('has_role', {_user_id: context.userId, _role: 'super-admin'});
  if (error || !allowed) throw new Error('Accès réservé au super-admin.');
  const {supabaseAdmin} = await import('@/integrations/supabase/client.server');
  const result = await supabaseAdmin.auth.admin.listUsers({page: data.page, perPage: 30});
  if (result.error) throw result.error;
  const ids = result.data.users.map(user => user.id);
  const roleResult = ids.length ? await context.supabase.from('user_roles').select('user_id,role').in('user_id', ids) : null;
  if (roleResult?.error) throw roleResult.error;
  return { users: result.data.users.map(user => ({ id: user.id, email: user.email ?? '', role: roleResult?.data?.find(row => row.user_id === user.id)?.role ?? 'simple-user', confirmed: !!user.email_confirmed_at })), hasMore: result.data.users.length === 30 };
});
export const changeAccountRole = createServerFn({method: 'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({userId: z.string().uuid(), role: z.enum(roles)})).handler(async ({context, data}) => {
  const {error} = await context.supabase.rpc('set_account_role', {target_user: data.userId, new_role: data.role});
  if (error) throw new Error(error.message);
  return {success: true};
});
