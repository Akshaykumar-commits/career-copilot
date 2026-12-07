"use server";

import { createClient } from "@/lib/supabase/server";
import { interviewQuestions, type InterviewAnswer, type InterviewRole, type InterviewSessionSummary } from "@/lib/questions";

export async function saveInterviewSession(role: InterviewRole, answers: InterviewAnswer[]) {
  if (!Object.hasOwn(interviewQuestions, role) || !Array.isArray(answers) || answers.length !== 8 || answers.some((item) => typeof item?.question !== "string" || typeof item?.answer !== "string" || typeof item?.score !== "number" || !item?.dimensions)) {
    return { error: "This interview session could not be saved. Please try again." };
  }

  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) return { error: "Please log in to save your interview." };

  const { error } = await supabase.from("interview_sessions").insert({ user_id: user.id, role, answers });
  if (error) return { error: "Your answers are ready, but we could not save this session. Check that the interview_sessions table is set up in Supabase." };

  const { data, error: historyError } = await supabase.from("interview_sessions").select("id, role, created_at, answers").eq("user_id", user.id).order("created_at", { ascending: false }).limit(10);
  return { sessions: (historyError ? [] : data ?? []) as InterviewSessionSummary[] };
}
