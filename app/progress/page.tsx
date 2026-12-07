import { WorkspaceLayout } from "@/components/workspace-layout";
import { calculateStreak, buildDashboardStats, sessionScore, type ActivityRecord } from "@/lib/career-data";
import { requireUser } from "@/lib/require-user";
import { ProgressView, type ChartPoint } from "./progress-view";
import { trackBySlug } from "@/lib/tracks";

export default async function ProgressPage() {
  const { supabase, user } = await requireUser();
  const [{ data: sessions }, { data: activities }] = await Promise.all([
    supabase.from("interview_sessions").select("id, role, answers, created_at").eq("user_id", user.id).order("created_at", { ascending: true }),
    supabase.from("activities").select("type, data, created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
  ]);
  const interviewRows = sessions ?? [];
  const activityRows = (activities ?? []) as ActivityRecord[];
  const stats = buildDashboardStats(interviewRows, activityRows);
  const streak = calculateStreak([...interviewRows.map((session) => session.created_at), ...activityRows.map((activity) => activity.created_at ?? "")].filter(Boolean));
  const completedSessions = interviewRows.filter((session) => sessionScore(session.answers) !== null);
  const chart: ChartPoint[] = completedSessions.slice(-12).map((session) => ({ date: session.created_at, role: trackBySlug[session.role]?.name ?? session.role ?? "Mock interview", score: sessionScore(session.answers) ?? 0 }));
  const trackCounts = new Map<string, number>();
  for (const session of completedSessions) { const name = trackBySlug[session.role]?.name ?? session.role ?? "Other"; trackCounts.set(name, (trackCounts.get(name) ?? 0) + 1); }
  const latestSkillGap = activityRows.find((activity) => activity.type === "skill_gap") ?? null;

  return <WorkspaceLayout email={user.email ?? ""}><main className="container dashboard feature-page"><ProgressView stats={stats} streak={streak} points={chart} trackCounts={[...trackCounts].map(([name, count]) => ({ name, count }))} activities={activityRows} sessions={interviewRows.map((session) => session.created_at)} latestSkillGap={latestSkillGap}/></main></WorkspaceLayout>;
}
