import Link from "next/link";
import { WorkspaceLayout } from "@/components/workspace-layout";
import { requireUser } from "@/lib/require-user";
import { languageRoadmaps } from "@/lib/language-roadmaps";
import { LanguageRoadmapView } from "./language-roadmap-view";

export default async function LanguageRoadmapPage({ params }: { params: Promise<{ slug: string }> }) {
  const { supabase, user } = await requireUser();
  const { slug } = await params;
  const roadmap = languageRoadmaps.find((item) => item.slug === slug);
  if (!roadmap) return <WorkspaceLayout email={user.email ?? ""}><main className="container dashboard feature-page"><section className="feature-card-panel language-roadmap-card"><span className="section-kicker">Language roadmap</span><h1>Not found</h1><p className="feature-intro">There isn’t a learning path for this address.</p><Link className="roadmap-back-link" href="/roadmap">Back to roadmaps</Link></section></main></WorkspaceLayout>;

  const { data } = await supabase.from("activities").select("data, created_at").eq("user_id", user.id).eq("type", "language_topic").order("created_at", { ascending: false });
  const latest = new Map<string, boolean>();
  for (const activity of data ?? []) {
    const value = activity.data as { slug?: unknown; level?: unknown; topicTitle?: unknown; completed?: unknown } | null;
    if (value?.slug !== slug || typeof value.level !== "string" || typeof value.topicTitle !== "string") continue;
    const id = `${value.slug}:${value.level}:${value.topicTitle}`;
    if (!latest.has(id)) latest.set(id, Boolean(value.completed));
  }
  const completedTopicIds = [...latest].filter(([, complete]) => complete).map(([id]) => id);

  return <WorkspaceLayout email={user.email ?? ""}><main className="container dashboard feature-page"><LanguageRoadmapView roadmap={roadmap} completedTopicIds={completedTopicIds}/></main></WorkspaceLayout>;
}
