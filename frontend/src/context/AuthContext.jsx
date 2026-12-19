import { createContext, useContext, useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabase-client";
import { fetchAccount } from "../services/accounts";

const AuthContext = createContext(undefined);

export const AuthProvider = ({ children }) => {
  const queryClient = useQueryClient();
  // undefined = session pas encore lue ; null = visiteur non connecté.
  const [session, setSession] = useState(undefined);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      // Les données privées ne doivent pas rester en mémoire après la déconnexion.
      if (event === "SIGNED_OUT") {
        queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== "public" });
      }
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient]);

  const user = session?.user ?? null;
  const account = useQuery({
    queryKey: ["account", user?.id],
    queryFn: () => fetchAccount(user.id),
    enabled: !!user,
  });

  const signInWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/account` },
    });
    if (error) throw error;
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  const suspended = account.data?.is_suspended ?? false;
  const value = {
    user,
    role: suspended ? null : (account.data?.role ?? null),
    suspended,
    ready: session !== undefined && (!user || !account.isPending),
    accountError: account.isError,
    retryAccount: account.refetch,
    signInWithGoogle,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth doit être utilisé dans AuthProvider");
  return context;
};
