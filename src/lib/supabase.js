import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export async function googleEnabled(signal) {
  const response = await fetch(new URL("/auth/v1/settings", supabaseUrl), {
    headers: { apikey: supabaseAnonKey },
    cache: "no-store",
    signal,
  });
  if (!response.ok) throw new Error("Unable to check sign-in providers.");
  return (await response.json()).external?.google === true;
}
