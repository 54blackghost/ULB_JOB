import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useRouter } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type { AccountRole } from './roles';
const SessionContext = createContext<{ user: User | null; role: AccountRole | null; ready: boolean; signOut: () => Promise<void> }>({ user: null, role: null, ready: false, signOut: async () => {} });
export function SessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [state, setState] = useState<{ user: User | null; role: AccountRole | null; ready: boolean }>({user: null, role: null, ready: false});
  useEffect(() => {
    let active = true;
    let version = 0;
    async function refresh() {
      const current = ++version;
      const { data: { user } } = await supabase.auth.getUser();
      const result = user ? await supabase.from('user_roles').select('role').eq('user_id', user.id).maybeSingle() : null;
      if (active && current === version) setState({user, role: result?.data?.role ?? null, ready: true});
    }
    void refresh();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(event => {
      if (!['SIGNED_IN', 'SIGNED_OUT', 'USER_UPDATED'].includes(event)) return;
      if (event === 'SIGNED_OUT') { ++version; setState({ user: null, role: null, ready: true }); }
      else void refresh();
      void router.invalidate();
      if (event !== 'SIGNED_OUT') void queryClient.invalidateQueries();
    });
    return () => {active = false; subscription.unsubscribe();};
  }, [router, queryClient]);
  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    await router.navigate({to: '/auth', replace: true});
  }
  return <SessionContext.Provider value={{...state, signOut}}>{children}</SessionContext.Provider>;
}
export const useAccount = () => useContext(SessionContext);
