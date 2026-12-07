import Link from "next/link";
import { WorkspaceLayout } from "@/components/workspace-layout";
import { requireUser } from "@/lib/require-user";
import { roleRoadmaps } from "@/lib/roadmaps";
import { skillProfiles } from "@/lib/skills";
import { roleSlug } from "../../roadmap-tool";
import { RoleRoadmapView } from "./role-roadmap-view";

export default async function RoleRoadmapPage({ params }: { params: Promise<{ slug: string }> }) {
  const { supabase, user } = await requireUser();
  const { slug } = await params;
  const plan = roleRoadmaps.find((item) => roleSlug(item.role) === slug);
  if (!plan) return <WorkspaceLayout email={user.email ?? ""}><main className="container dashboard feature-page"><section className="feature-card-panel language-roadmap-card"><span className="section-kicker">Role roadmap</span><h1>Not found</h1><p className="feature-intro">There isn’t a role roadmap for this address.</p><Link className="roadmap-back-link" href="/roadmap">Back to roadmaps</Link></section></main></WorkspaceLayout>;

  const [{ data: gapRows }, { data: taskRows }] = await Promise.all([
    supabase.from("activities").select("data, created_at").eq("user_id", user.id).eq("type", "skill_gap").order("created_at", { ascending: false }),
    supabase.from("activities").select("data, created_at").eq("user_id", user.id).eq("type", "roadmap_task").order("created_at", { ascending: false }),
  ]);
  const gapRow = (gapRows ?? []).find((row) => (row.data as { role?: unknown } | null)?.role === plan.role);
  const gapData = gapRow?.data as { missingSkills?: unknown } | undefined;
  const missingSkills = Array.isArray(gapData?.missingSkills) ? gapData.missingSkills.filter((skill): skill is string => typeof skill === "string") : null;
  const states = new Map<string, boolean>();
  for (const row of taskRows ?? []) {
    const data = row.data as { role?: unknown; week?: unknown; taskTitle?: unknown; completed?: unknown } | null;
    if (data?.role !== plan.role || typeof data.week !== "number" || typeof data.taskTitle !== "string") continue;
    const id = `${data.role}:${data.week}:${data.taskTitle}`;
    if (!states.has(id)) states.set(id, Boolean(data.completed));
  }
  const completedTaskIds = [...states].filter(([, done]) => done).map(([id]) => id);
  const summary = skillProfiles.find((item) => item.name === plan.role)?.summary ?? "A focused plan to build role-ready skills.";

  return <WorkspaceLayout email={user.email ?? ""}><main className="container dashboard feature-page"><RoleRoadmapView plan={plan} summary={summary} missingSkills={missingSkills} completedTaskIds={completedTaskIds}/></main></WorkspaceLayout>;
}
