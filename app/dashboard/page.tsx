import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { WorkspaceLayout } from "@/components/workspace-layout";
import { buildDashboardStats } from "@/lib/career-data";

const features = [
  { title: "Mock Interview", detail: "Practice answers and build confidence.", href: "/interview", stat: (s: ReturnType<typeof buildDashboardStats>) => `${s.interviews} completed` },
  { title: "Resume Check", detail: "Make your experience easy to understand.", href: "/resume", stat: (s: ReturnType<typeof buildDashboardStats>) => s.resumeScore === null ? "Ready for your first check" : `Latest match: ${s.resumeScore}%` },
  { title: "Skill Gaps", detail: "See what your target role expects.", href: "/skills", stat: (s: ReturnType<typeof buildDashboardStats>) => s.missingSkills === null ? "Choose a target role" : `${s.missingSkills} skills to build` },
  { title: "Roadmap", detail: "Make steady progress each week.", href: "/roadmap", stat: (s: ReturnType<typeof buildDashboardStats>) => `${s.roadmapPercent}% complete` },
  { title: "Progress", detail: "Notice how far your practice has come.", href: "/progress", stat: (s: ReturnType<typeof buildDashboardStats>) => `${s.readiness}% readiness` },
];

export default async function DashboardPage() {
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const supabase = configured ? await createClient() : null;
  const { data: { user } = { user: null } } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
  if (configured && !user) redirect("/login");
  const name = typeof user?.user_metadata?.full_name === "string" ? user.user_metadata.full_name.trim() : "";
  let interviews: Array<{ answers: unknown }> = [];
  let activities: Array<{ type: string; data: unknown; created_at: string }> = [];
  if (supabase && user) {
    const [{ data: interviewRows }, { data: activityRows }] = await Promise.all([
      supabase.from("interview_sessions").select("answers").eq("user_id", user.id),
      supabase.from("activities").select("type, data, created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
    ]);
    interviews = interviewRows ?? [];
    activities = activityRows ?? [];
  }
  const stats = buildDashboardStats(interviews, activities);

  return <WorkspaceLayout email={user?.email ?? ""}><main className="container dashboard">
    <div className="dash-heading"><div><span className="section-kicker">Your workspace</span><h1>{name ? `Welcome, ${name.split(" ")[0]}` : "Your next step starts here"}</h1><p>Pick a place to focus. We’ll help you move forward.</p></div></div>
    {!configured && <p className="not-configured">Connect your Supabase project to enable sign in. Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to <code>.env.local</code>, then restart the app.</p>}
    <section><div className="section-heading"><span className="section-label">01 / 05</span><h2>Career services</h2><p>Everything you need to prepare for your next opportunity.</p></div><div className="feature-grid">{features.map((item)=><Link className="feature-card feature-card-link" href={item.href} key={item.title}><div className="card-top"><div className="feature-icon"><span aria-hidden="true">{item.title === "Mock Interview" ? "✳" : item.title === "Resume Check" ? "▤" : item.title === "Skill Gaps" ? "◉" : item.title === "Roadmap" ? "↗" : "✦"}</span></div><span className="coming-label">Open</span></div><h3>{item.title}</h3><p>{item.detail}</p><span className="dashboard-card-stat">{item.stat(stats)}</span></Link>)}</div></section>
  </main></WorkspaceLayout>;
}
