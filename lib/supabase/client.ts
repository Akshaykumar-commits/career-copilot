import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url) throw new Error("Supabase URL is missing. Set NEXT_PUBLIC_SUPABASE_URL in .env.local to your project URL (https://<project>.supabase.co).");
  if (!url.startsWith("https://") || !url.endsWith(".supabase.co")) {
    throw new Error("Supabase URL is invalid. Set NEXT_PUBLIC_SUPABASE_URL in .env.local to your project URL (https://<project>.supabase.co), with no extra path.");
  }
  if (!key) throw new Error("Supabase is not configured yet. Add your anon key to .env.local.");
  return createBrowserClient(url, key);
}
