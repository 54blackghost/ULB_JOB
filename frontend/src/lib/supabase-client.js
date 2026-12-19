import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Configuration Supabase absente : renseigne le fichier .env (voir .env.example).");
}

// À lire avant createClient, qui nettoie l'URL : un lien email expiré
// revient avec #error=...
export const openedFromInvalidLink = new URLSearchParams(window.location.hash.slice(1)).has("error");

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
