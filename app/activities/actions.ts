"use server";

import { createClient } from "@/lib/supabase/server";

export async function saveActivity(type: "resume_check" | "skill_gap" | "roadmap_task" | "language_topic", data: Record<string, unknown>) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { error: "Please log in to save your progress." };
  const { error } = await supabase.from("activities").insert({ user_id: user.id, type, data });
  if (error) return { error: "We could not save this yet. Check that the activities table has been added in Supabase." };
  return { ok: true };
}
