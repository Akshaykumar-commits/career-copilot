import { redirect } from "next/navigation";
import { WorkspaceLayout } from "@/components/workspace-layout";
import { createClient } from "@/lib/supabase/server";
import type { InterviewSessionSummary } from "@/lib/questions";
import { InterviewFlow } from "./interview-flow";

export default async function InterviewPage({ searchParams }: { searchParams: Promise<{ session?: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { session: sessionId } = await searchParams;
  const { data } = await supabase.from("interview_sessions").select("id, role, created_at, answers").eq("user_id", user.id).order("created_at", { ascending: false }).limit(10);
  const sessions = data ?? [];
  const selectedSession = sessionId ? sessions.find((session) => session.id === sessionId) ?? null : null;

  return <WorkspaceLayout email={user.email ?? ""}><InterviewFlow initialSessions={sessions as InterviewSessionSummary[]} selectedSession={selectedSession as InterviewSessionSummary | null}/></WorkspaceLayout>;
}
