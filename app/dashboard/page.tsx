import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { WorkspaceLayout } from "@/components/workspace-layout";
import { buildDashboardStats, objectData, sessionScore, type ActivityRecord } from "@/lib/career-data";
import { interviewTracks } from "@/lib/tracks";

type Session = { role?: string | null; answers: unknown; created_at?: string | null };
type Activity = ActivityRecord & { created_at: string };
const dateTime = new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
const dateShort = new Intl.DateTimeFormat("en", { weekday: "short" });
const tips = [
  "BRIEFING // Turn one project result into a clear before-and-after story.",
  "BRIEFING // Practice explaining a technical choice in plain language.",
  "BRIEFING // Add one measurable outcome to your strongest resume bullet.",
  "BRIEFING // Spend ten minutes reviewing a skill you used this week.",
  "BRIEFING // Keep interview answers focused: context, action, result.",
  "BRIEFING // Choose a small task and finish it before starting another.",
  "BRIEFING // Revisit one job description and note its repeated skills.",
  "BRIEFING // Explain a recent bug fix as if you were teaching a teammate.",
  "BRIEFING // Save a short note about what you learned from today's work.",
  "BRIEFING // Make your next practice session specific and time-boxed.",
];
const moduleMeta = [
  { title: "Mock Interview", description: "Practice a focused answer.", href: "/interview", icon: "◉" },
  { title: "Resume Check", description: "Compare your resume with a role.", href: "/resume", icon: "▤" },
  { title: "Skill Gaps", description: "Prioritize what to learn next.", href: "/skills", icon: "⌁" },
  { title: "Roadmap", description: "Turn goals into weekly steps.", href: "/roadmap", icon: "↗" },
  { title: "Progress", description: "Review your practice history.", href: "/progress", icon: "▥" },
];

function dayIndex(date = new Date()) { const start = new Date(date.getFullYear(), 0, 0); return Math.floor((date.getTime() - start.getTime()) / 86400000); }
function slugify(value: string) { return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
function relativeTime(value: string) {
  const diff = Math.max(0, Date.now() - new Date(value).getTime());
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days < 7 ? `${days}d ago` : new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(value));
}
function EmptyGrid({ text, href, button = "Open module" }: { text: string; href: string; button?: string }) {
  return <div className="cc-empty"><svg aria-hidden="true" viewBox="0 0 64 40"><path d="M1 1h62v38H1zM16 1v38M32 1v38M48 1v38M1 14h62M1 27h62"/><circle cx="32" cy="20" r="4"/></svg><p>{text}</p><Link href={href}>{button}</Link></div>;
}
function CornerPanel({ className = "", children, label }: { className?: string; children: React.ReactNode; label?: string }) {
  return <section className={`cc-panel ${className}`} aria-label={label}>{children}<i className="cc-corner cc-corner-tl"/><i className="cc-corner cc-corner-tr"/><i className="cc-corner cc-corner-bl"/><i className="cc-corner cc-corner-br"/></section>;
}
function RadialGauge({ value }: { value: number }) {
  const radius = 70; const circumference = 2 * Math.PI * radius; const dash = circumference * value / 100;
  return <svg className="cc-gauge" viewBox="0 0 180 180" role="img" aria-label={`Job readiness index ${value} out of 100`}>
    <defs><linearGradient id="readiness-gradient"><stop stopColor="#22d3ee"/><stop offset="1" stopColor="#2563eb"/></linearGradient><filter id="readiness-glow"><feGaussianBlur stdDeviation="3" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    {Array.from({ length: 40 }, (_, i) => { const angle = (i * 9 - 90) * Math.PI / 180; return <line key={i} x1={90 + Math.cos(angle) * 82} y1={90 + Math.sin(angle) * 82} x2={90 + Math.cos(angle) * (i % 5 === 0 ? 88 : 85)} y2={90 + Math.sin(angle) * (i % 5 === 0 ? 88 : 85)} className="cc-gauge-tick"/>; })}
    <circle cx="90" cy="90" r={radius} className="cc-gauge-track"/><circle cx="90" cy="90" r={radius} className="cc-gauge-value" strokeDasharray={`${dash} ${circumference}`} filter="url(#readiness-glow)" transform="rotate(-90 90 90)"/>
    <text x="90" y="91" className="cc-gauge-number">{value}</text><text x="90" y="109" className="cc-gauge-sub">OUT OF 100</text>
  </svg>;
}
function Meter({ label, value, display }: { label: string; value: number | null; display: string }) {
  const normalized = Math.max(0, Math.min(100, value ?? 0));
  return <div className="cc-meter"><div><span>{label}</span><strong>{display}</strong></div><div className="cc-meter-track" role="progressbar" aria-label={label} aria-valuenow={normalized} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${normalized}%` }}/></div></div>;
}
function Sparkline({ values, label }: { values: number[]; label: string }) {
  const max = Math.max(1, ...values); const points = values.map((v, i) => `${i * 14},${25 - (v / max) * 21}`).join(" ");
  return <svg className="cc-sparkline" viewBox="0 0 84 28" role="img" aria-label={label}><polyline points={points}/><circle cx={(values.length - 1) * 14} cy={25 - (values[values.length - 1] / max) * 21} r="2.3"/></svg>;
}
function ActivityChart({ counts }: { counts: number[] }) {
  const max = Math.max(1, ...counts);
  return <svg className="cc-activity-chart" viewBox="0 0 700 190" role="img" aria-label="Activity over the last seven days">
    <defs><filter id="bar-glow"><feGaussianBlur stdDeviation="3" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    {[0, 1, 2, 3].map((row) => <line key={row} x1="28" x2="690" y1={20 + row * 42} y2={20 + row * 42} className="cc-chart-grid"/>)}
    {counts.map((count, i) => { const x = 66 + i * 94; const height = count ? Math.max(5, count / max * 116) : 2; const date = new Date(); date.setDate(date.getDate() - (6 - i)); return <g key={i} tabIndex={0} role="img" aria-label={`${dateShort.format(date)}: ${count} activities`}><title>{`${dateShort.format(date)} — ${count} ${count === 1 ? "activity" : "activities"}`}</title><rect x={x} y={150 - height} width="38" height={height} rx="6" className="cc-bar" filter={count ? "url(#bar-glow)" : undefined}/><circle cx={x + 19} cy={150 - height} r="3" className="cc-bar-cap"/><text x={x + 19} y="176" textAnchor="middle">{dateShort.format(date)}</text></g>; })}
  </svg>;
}

export default async function DashboardPage() {
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const supabase = configured ? await createClient() : null;
  const { data: { user } = { user: null } } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
  if (configured && !user) redirect("/login");
  const metadataName = typeof user?.user_metadata?.full_name === "string" ? user.user_metadata.full_name.trim().split(/\s+/)[0] : "";
  const emailName = user?.email?.split("@")[0]?.split(/[._-]/)[0] ?? "";
  const displayName = metadataName || (emailName ? emailName.charAt(0).toUpperCase() + emailName.slice(1) : "");
  let sessions: Session[] = [];
  let activities: Activity[] = [];
  if (supabase && user) {
    const [{ data: interviewRows }, { data: activityRows }] = await Promise.all([
      supabase.from("interview_sessions").select("role, answers, created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.from("activities").select("type, data, created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
    ]);
    sessions = (interviewRows ?? []) as Session[];
    activities = (activityRows ?? []) as Activity[];
  }
  const stats = buildDashboardStats(sessions, activities);
  const today = new Date(); const todayStart = new Date(today); todayStart.setHours(0, 0, 0, 0);
  const weekStart = new Date(todayStart); weekStart.setDate(weekStart.getDate() - 6);
  const previousStart = new Date(weekStart); previousStart.setDate(previousStart.getDate() - 7);
  const allEvents = [...sessions.filter((s) => s.created_at).map((s) => ({ type: "interview", created_at: s.created_at!, data: { role: s.role } })), ...activities].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  const events = allEvents.slice(0, 6);
  const datedAll = [...sessions.filter((s) => s.created_at).map((s) => ({ created_at: s.created_at! })), ...activities];
  const activityCounts = Array.from({ length: 7 }, (_, offset) => { const d = new Date(todayStart); d.setDate(d.getDate() - (6 - offset)); const key = d.toDateString(); return datedAll.filter((row) => new Date(row.created_at).toDateString() === key).length; });
  const weekSessions = sessions.filter((s) => s.created_at && new Date(s.created_at) >= weekStart);
  const oldWeekSessions = sessions.filter((s) => s.created_at && new Date(s.created_at) >= previousStart && new Date(s.created_at) < weekStart);
  const weekResume = activities.filter((a) => a.type === "resume_check" && new Date(a.created_at) >= weekStart);
  const oldWeekResume = activities.filter((a) => a.type === "resume_check" && new Date(a.created_at) >= previousStart && new Date(a.created_at) < weekStart);
  const roadmapStates = new Map<string, { completed: boolean; created_at: string }>();
  for (const activity of activities) {
    if (activity.type !== "roadmap_task") continue;
    const data = objectData(activity.data);
    const key = typeof data.taskId === "string" ? data.taskId : `${String(data.role ?? "")}:${String(data.week ?? "")}:${String(data.taskTitle ?? "")}`;
    if (key !== "::" && !roadmapStates.has(key)) roadmapStates.set(key, { completed: data.completed === true, created_at: activity.created_at });
  }
  const weekRoadmap = [...roadmapStates.values()].filter((state) => state.completed && new Date(state.created_at) >= weekStart);
  const oldWeekRoadmap = [...roadmapStates.values()].filter((state) => state.completed && new Date(state.created_at) >= previousStart && new Date(state.created_at) < weekStart);
  const avgFor = (rows: Session[]) => { const values = rows.map((s) => sessionScore(s.answers)).filter((v): v is number => v !== null); return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0; };
  const skillActivity = activities.find((a) => a.type === "skill_gap");
  const skillData = skillActivity ? objectData(skillActivity.data) : {};
  const missingSkills = Array.isArray(skillData.missingSkills) ? skillData.missingSkills.filter((v): v is string => typeof v === "string") : [];
  const chosenRole = typeof skillData.role === "string" ? skillData.role : "";
  const roleHref = chosenRole ? `/roadmap/role/${slugify(chosenRole)}` : "/roadmap";
  const latestResume = activities.find((a) => a.type === "resume_check");
  const practiced = new Set(sessions.map((s) => s.role).filter((v): v is string => Boolean(v)));
  const suggested = interviewTracks.filter((track) => !practiced.has(track.slug)).slice(0, 3);
  const hasAny = sessions.length > 0 || activities.length > 0;
  let mission = { title: "START SIMULATION: Run a short mock interview to calibrate your baseline.", href: "/interview", action: "Launch interview" };
  if (sessions.length && stats.interviewAverage !== null && stats.interviewAverage < 6) mission = { title: "FOCUS DIRECTIVE: Practice STAR answers to strengthen your interview score.", href: "/interview", action: "Practice answers" };
  else if (sessions.length && !latestResume) mission = { title: "NEXT ACTION: Run a Resume Check against a role you want.", href: "/resume", action: "Check resume" };
  else if (missingSkills.length) mission = { title: `ROADMAP DIRECTIVE: Start week 1 and focus on ${missingSkills[0]}.`, href: roleHref, action: "Open roadmap" };
  else if (!sessions.length) mission = { title: "START SIMULATION: Run a short mock interview to calibrate your baseline.", href: "/interview", action: "Launch interview" };
  else if (!latestResume) mission = { title: "NEXT ACTION: Run a Resume Check against a role you want.", href: "/resume", action: "Check resume" };

  const totalResume = activities.filter((a) => a.type === "resume_check").length;
  const roadmapDone = [...roadmapStates.values()].filter((state) => state.completed).length;
  const statTiles = [
    { label: "INTERVIEWS COMPLETED", value: sessions.length, values: [oldWeekSessions.length, weekSessions.length], href: "/interview" },
    { label: "AVERAGE INTERVIEW SCORE", value: stats.interviewAverage === null ? "—" : `${stats.interviewAverage}/10`, values: [avgFor(oldWeekSessions), avgFor(weekSessions)], href: "/progress" },
    { label: "RESUME CHECKS RUN", value: totalResume, values: [oldWeekResume.length, weekResume.length], href: "/resume" },
    { label: "ROADMAP TASKS DONE", value: roadmapDone, values: [oldWeekRoadmap.length, weekRoadmap.length], href: "/roadmap" },
  ];

  return <WorkspaceLayout email={user?.email ?? ""}><main className="container dashboard cc-dashboard">
    <header className="cc-status-header"><div><span className="cc-label">COMMAND CENTER / OVERVIEW</span><h1>Welcome back, {displayName || "Operator"}</h1><p><i className="cc-online-dot"/> SYSTEM STATUS: ONLINE</p></div><time className="cc-clock" dateTime={today.toISOString()}>{dateTime.format(today).toUpperCase()}</time></header>

    <CornerPanel className="cc-core" label="Job readiness index">
      <div className="cc-core-gauge"><span className="cc-label">JOB READINESS INDEX</span><RadialGauge value={stats.readiness}/><p>Combines interview average, latest resume match, and roadmap completion.</p></div>
      <div className="cc-core-meters"><Meter label="INTERVIEWS" value={stats.interviewAverage === null ? null : stats.interviewAverage * 10} display={stats.interviewAverage === null ? "—" : `${stats.interviewAverage}/10`}/><Meter label="RESUME MATCH" value={stats.resumeScore} display={stats.resumeScore === null ? "—" : `${stats.resumeScore}%`}/><Meter label="ROADMAP" value={stats.roadmapPercent} display={`${stats.roadmapPercent}%`}/>{!hasAny && <EmptyGrid text="Complete your first interview to begin calibration." href="/interview" button="Start first interview"/>}</div>
    </CornerPanel>

    <div className="cc-stat-grid">{statTiles.map((tile) => { const trend = tile.values[1] > tile.values[0] ? "up" : tile.values[1] < tile.values[0] ? "down" : "flat"; return <Link href={tile.href} className="cc-panel cc-stat-tile" key={tile.label}><span className="cc-label">{tile.label}</span><div className="cc-stat-bottom"><strong>{tile.value}</strong><Sparkline values={tile.values} label={`${tile.label} this week compared with last week`}/></div><span className={`cc-trend cc-trend-${trend}`}>{trend === "up" ? "▲ UP" : trend === "down" ? "▼ DOWN" : "— FLAT"} <small>vs last week</small></span><i className="cc-corner cc-corner-tl"/><i className="cc-corner cc-corner-tr"/><i className="cc-corner cc-corner-bl"/><i className="cc-corner cc-corner-br"/></Link>; })}</div>

    <CornerPanel className="cc-mission" label="Mission brief"><div><span className="cc-label">MISSION BRIEF / NEXT ACTION</span><h2>{mission.title}</h2></div><Link className="cc-button" href={mission.href}>{mission.action}<span aria-hidden="true"> ↗</span></Link></CornerPanel>

    <CornerPanel className="cc-radar" label="Seven day activity radar"><div className="cc-panel-heading"><div><span className="cc-label">ACTIVITY RADAR</span><h2>Seven-day signal</h2></div><span className="cc-live"><i/>LIVE DATA</span></div>{hasAny ? <ActivityChart counts={activityCounts}/> : <EmptyGrid text="Your activity will appear here as you practice." href="/interview" button="Start practicing"/>}</CornerPanel>

    <div className="cc-two-col"><CornerPanel className="cc-event-panel" label="Event log"><div className="cc-panel-heading"><div><span className="cc-label">SYSTEM EVENTS</span><h2>Event log</h2></div><span className="cc-label">LAST 06</span></div>{events.length ? <ol className="cc-event-list">{events.map((event, i) => { const role = typeof objectData(event.data).role === "string" ? objectData(event.data).role as string : ""; const typeText = event.type === "interview" ? `Interview session${role ? ` · ${role}` : " completed"}` : event.type === "resume_check" ? "Resume check completed" : event.type === "skill_gap" ? "Skill gap analysis saved" : event.type === "roadmap_task" ? "Roadmap progress updated" : event.type === "language_topic" ? "Language topic completed" : `${event.type.replaceAll("_", " ")} saved`; return <li key={`${event.type}-${event.created_at}-${i}`}><span className="cc-event-icon">{event.type === "interview" ? "◉" : event.type === "resume_check" ? "▤" : event.type === "skill_gap" ? "⌁" : "↗"}</span><span>{typeText}</span><time dateTime={event.created_at}>{relativeTime(event.created_at)}</time></li>; })}</ol> : <EmptyGrid text="Saved practice events will show up in this timeline." href="/interview" button="Create first event"/>}</CornerPanel>
      <CornerPanel className="cc-suggest-panel" label="Suggested tracks"><div className="cc-panel-heading"><div><span className="cc-label">UNEXPLORED MODULES</span><h2>Suggested tracks</h2></div></div>{suggested.length ? <ul className="cc-suggest-list">{suggested.map((track) => <li key={track.slug}><span><small>{track.group === "role" ? "JOB ROLE" : "LANGUAGE"}</small><strong>{track.name}</strong></span><Link href="/interview">Launch <span aria-hidden="true">↗</span></Link></li>)}</ul> : <EmptyGrid text="You have practiced every available track." href="/interview" button="Review tracks"/>}</CornerPanel></div>

    <section className="cc-modules"><div className="cc-panel-heading"><div><span className="cc-label">AVAILABLE SYSTEMS</span><h2>Module grid</h2></div></div><div className="cc-module-grid">{moduleMeta.map((module) => { const status = module.title === "Mock Interview" ? sessions.length ? `${sessions.length} sessions` : "Not started" : module.title === "Resume Check" ? totalResume ? `${totalResume} checks` : "Not started" : module.title === "Skill Gaps" ? skillActivity ? `${missingSkills.length} gaps found` : "Not started" : module.title === "Roadmap" ? roadmapDone ? `${roadmapDone} tasks done` : "Not started" : `${stats.readiness}% readiness`; return <Link href={module.href} className="cc-panel cc-module" key={module.title}><span className="cc-module-icon" aria-hidden="true">{module.icon}</span><span className="cc-label">{module.title.toUpperCase()}</span><p>{module.description}</p><strong>{status}</strong><span className="cc-module-arrow" aria-hidden="true">↗</span></Link>; })}</div></section>

    <div className="cc-briefing"><span>▰ {tips[dayIndex() % tips.length].toUpperCase()}</span><span>DAILY BRIEFING / {today.getFullYear()}-{String(today.getMonth() + 1).padStart(2, "0")}-{String(today.getDate()).padStart(2, "0")}</span></div>
    {!configured && <p className="not-configured">Connect your Supabase project to enable sign in. Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to <code>.env.local</code>, then restart the app.</p>}
  </main></WorkspaceLayout>;
}
