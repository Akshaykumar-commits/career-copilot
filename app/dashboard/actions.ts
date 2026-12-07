"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function saveWeeklyGoal(interviews: number, resumeChecks: number) {
  const safeInterviews = Math.max(1, Math.min(50, Math.floor(interviews)));
  const safeResumeChecks = Math.max(1, Math.min(50, Math.floor(resumeChecks)));
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { error: "Please log in to save your weekly goal." };
  const { error } = await supabase.from("activities").insert({ user_id: user.id, type: "weekly_goal", data: { interviews: safeInterviews, resumeChecks: safeResumeChecks } });
  return error ? { error: "We could not save your goal. Please try again." } : { ok: true };
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
