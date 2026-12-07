import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { WorkspaceLayout } from "@/components/workspace-layout";
import { answerScores, buildDashboardStats, objectData, sessionScore } from "@/lib/career-data";
import { interviewTracks } from "@/lib/tracks";
import { interviewQuestions } from "@/lib/questions";
import { FocusTimerCard, ShareProgressCard, WeeklyGoalCard } from "@/app/dashboard/overview-extras";

const features = [
  { title: "Mock Interview", detail: "Practice answers and build confidence.", href: "/interview", stat: (s: ReturnType<typeof buildDashboardStats>) => `${s.interviews} completed` },
  { title: "Resume Check", detail: "Make your experience easy to understand.", href: "/resume", stat: (s: ReturnType<typeof buildDashboardStats>) => s.resumeScore === null ? "Ready for your first check" : `Latest match: ${s.resumeScore}%` },
  { title: "Skill Gaps", detail: "See what your target role expects.", href: "/skills", stat: (s: ReturnType<typeof buildDashboardStats>) => s.missingSkills === null ? "Choose a target role" : `${s.missingSkills} skills to build` },
  { title: "Roadmap", detail: "Make steady progress each week.", href: "/roadmap", stat: (s: ReturnType<typeof buildDashboardStats>) => `${s.roadmapPercent}% complete` },
  { title: "Progress", detail: "Notice how far your practice has come.", href: "/progress", stat: (s: ReturnType<typeof buildDashboardStats>) => `${s.readiness}% readiness` },
];

const dailyTips = [
  "Turn one project result into a clear before-and-after story.",
  "Practice explaining a technical choice in plain language.",
  "Add one measurable outcome to your strongest resume bullet.",
  "Spend ten minutes reviewing a skill you used this week.",
  "Keep interview answers focused: context, action, result.",
  "Choose a small task and finish it before starting another.",
  "Revisit a job description and note its repeated skills.",
  "Explain a recent bug fix as if you were teaching a teammate.",
  "Save a short note about what you learned from today's work.",
  "Make your next practice session specific and time-boxed.",
];
const statMeta = [
  { label: "Interviews completed", color: "blue", href: "/interview" },
  { label: "Average interview score", color: "cyan", href: "/progress" },
  { label: "Resume checks run", color: "violet", href: "/resume" },
  { label: "Roadmap tasks done", color: "green", href: "/roadmap" },
];
const moduleColors = ["blue", "cyan", "violet", "green", "amber"];

function getDayIndex(date = new Date()) { const start = new Date(date.getFullYear(), 0, 0); return Math.floor((date.getTime() - start.getTime()) / 86400000); }
function GridIllustration() { return <svg className="overview-empty-art" viewBox="0 0 72 48" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><rect x="27" y="3" width="18" height="18" rx="5"/><rect x="51" y="3" width="18" height="18" rx="5"/><rect x="3" y="27" width="18" height="18" rx="5"/><rect x="27" y="27" width="18" height="18" rx="5"/><rect x="51" y="27" width="18" height="18" rx="5"/></svg>; }
function EmptyHint({ text, href, label }: { text: string; href: string; label: string }) { return <div className="overview-empty"><GridIllustration/><p>{text}</p><Link className="overview-small-button" href={href}>{label}</Link></div>; }
function ReadinessDonut({ score, interview, resume, roadmap, empty }: { score: number; interview: number | null; resume: number | null; roadmap: number; empty: boolean }) {
  const circumference = 2 * Math.PI * 45;
  return <div className="overview-donut-layout"><svg className="overview-donut" viewBox="0 0 112 112" role="img" aria-label={`Readiness ${score} percent`}><circle className="overview-donut-track" cx="56" cy="56" r="45"/><circle className="overview-donut-value" cx="56" cy="56" r="45" strokeDasharray={`${circumference * score / 100} ${circumference}`} transform="rotate(-90 56 56)"/><text x="56" y="54">{score}%</text><text className="overview-donut-sub" x="56" y="68">READY</text></svg><div className="overview-donut-details"><ul className="overview-legend"><li><i className="legend-interview"/>Interviews <strong>{interview === null ? "—" : `${interview}/10`}</strong></li><li><i className="legend-resume"/>Resume match <strong>{resume === null ? "—" : `${resume}%`}</strong></li><li><i className="legend-roadmap"/>Roadmap <strong>{roadmap}%</strong></li></ul>{empty && <EmptyHint text="Your readiness builds as you practice." href="/interview" label="Start an interview"/>}</div></div>;
}
function Sparkline({ values, label, empty }: { values: number[]; label: string; empty: boolean }) {
  const max = Math.max(1, ...values); const points = values.map((value, index) => `${index * 12 + 1},${24 - value / max * 18}`).join(" ");
  return <svg className={`overview-sparkline${empty ? " is-empty" : ""}`} viewBox="0 0 74 28" role="img" aria-label={label}>{empty ? <line x1="1" x2="73" y1="20" y2="20"/> : <polyline points={points}/>}</svg>;
}
function WeeklyChart({ counts, empty }: { counts: number[]; empty: boolean }) {
  const max = Math.max(1, ...counts); const labels = ["S", "M", "T", "W", "T", "F", "S"];
  return <svg className="overview-week-chart" viewBox="0 0 350 152" role="img" aria-label="Activity by day over the last seven days">{counts.map((count, index) => { const height = empty ? 9 : Math.max(count ? 9 : 3, count / max * 94); const x = index * 48 + 11; const day = new Date(); day.setDate(day.getDate() - (6 - index)); return <g key={`${day.toDateString()}-${index}`}><title>{`${day.toLocaleDateString("en", { weekday: "long" })}: ${count} ${count === 1 ? "activity" : "activities"}`}</title><rect className={empty ? "overview-placeholder-bar" : "overview-activity-bar"} x={x} y={112 - height} width="24" height={height} rx="6"/><text x={x + 12} y="137" textAnchor="middle">{labels[day.getDay()]}</text></g>; })}</svg>;
}
function BadgeIcon({ kind, earned }: { kind: string; earned: boolean }) {
  return <svg className={`achievement-icon${earned ? " earned" : " locked"}`} viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/><path d={kind === "interview" ? "M14 16h20v14H22l-7 5v-5h-1zM19 21h10M19 25h7" : kind === "five" ? "M16 15h16v18H16zM20 20h8M20 24h8M20 28h5" : kind === "resume" ? "M17 13h14v22H17zM20 19h8M20 23h8M20 27h6" : kind === "score" ? "M24 12l3.6 7.3 8.1 1.2-5.9 5.8 1.4 8.1-7.2-3.8-7.2 3.8 1.4-8.1-5.9-5.8 8.1-1.2z" : kind === "streak" ? "M25 12c2 6-4 7-1 12 2-3 5-3 5-8 5 5 7 9 5 14-2 6-8 8-14 5-7-4-6-12 0-18 0 5 3 6 5 7-1-4 1-8 0-12z" : kind === "roadmap" ? "M15 15h7v7h-7zM26 26h7v7h-7zM22 18h5v8M26 18h7v8" : kind === "skill" ? "M15 16h18M15 24h18M15 32h18M18 13v6M23 21v6M29 29v6" : "M15 29a10 10 0 1 1 18 0l-2 3H17zM20 36h8M21 40h6"} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>{!earned && <g className="achievement-lock"><rect x="18" y="20" width="12" height="10" rx="2"/><path d="M21 20v-3a3 3 0 0 1 6 0v3"/></g>}</svg>;
}

export default async function DashboardPage() {
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const supabase = configured ? await createClient() : null;
  const { data: { user } = { user: null } } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
  if (configured && !user) redirect("/login");
  const name = typeof user?.user_metadata?.full_name === "string" ? user.user_metadata.full_name.trim() : "";
  let interviews: Array<{ answers: unknown; role?: string | null; created_at?: string }> = [];
  let activities: Array<{ type: string; data: unknown; created_at: string }> = [];
  if (supabase && user) {
    const [{ data: interviewRows }, { data: activityRows }] = await Promise.all([
      supabase.from("interview_sessions").select("answers, role, created_at").eq("user_id", user.id).order("created_at", { ascending: true }),
      supabase.from("activities").select("type, data, created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
    ]);
    interviews = interviewRows ?? [];
    activities = activityRows ?? [];
  }
  const stats = buildDashboardStats(interviews, activities);
  const now = new Date();
  const dailyKeys = Array.from({ length: 7 }, (_, index) => { const date = new Date(now); date.setDate(date.getDate() - (6 - index)); date.setHours(0, 0, 0, 0); return date.toDateString(); });
  const sessionsByDay = dailyKeys.map((key) => interviews.filter((session) => session.created_at && new Date(session.created_at).toDateString() === key));
  const activitiesByDay = dailyKeys.map((key) => activities.filter((activity) => new Date(activity.created_at).toDateString() === key));
  const interviewDays = sessionsByDay.map((rows) => rows.length);
  const scoreDays = sessionsByDay.map((rows) => { const scores = rows.map((row) => sessionScore(row.answers)).filter((score): score is number => score !== null); return scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : 0; });
  const resumeDays = activitiesByDay.map((rows) => rows.filter((row) => row.type === "resume_check").length);
  const roadmapDays = activitiesByDay.map((rows) => rows.filter((row) => row.type === "roadmap_task" && objectData(row.data).completed === true).length);
  const activityDays = dailyKeys.map((key, index) => sessionsByDay[index].length + activitiesByDay[index].length);
  const chartEmpty = activityDays.every((count) => count === 0);
  const latestSkillGap = activities.find((activity) => activity.type === "skill_gap");
  const skillData = latestSkillGap ? objectData(latestSkillGap.data) : {};
  const missingSkills = Array.isArray(skillData.missingSkills) ? skillData.missingSkills.filter((value): value is string => typeof value === "string") : [];
  const practicedTracks = new Set(interviews.map((session) => session.role).filter((role): role is string => Boolean(role)));
  const suggestions = interviewTracks.filter((track) => !practicedTracks.has(track.slug)).slice(0, 3);
  const resumeChecks = activities.filter((activity) => activity.type === "resume_check");
  const roadmapStates = new Map<string, boolean>();
  for (const activity of activities) {
    if (activity.type !== "roadmap_task") continue;
    const data = objectData(activity.data);
    const taskKey = typeof data.taskId === "string" ? data.taskId : `${String(data.role ?? "")}:${String(data.week ?? "")}:${String(data.taskTitle ?? "")}`;
    if (taskKey !== "::" && !roadmapStates.has(taskKey)) roadmapStates.set(taskKey, data.completed === true);
  }
  const roadmapDone = [...roadmapStates.values()].filter(Boolean).length;
  const noInterviewData = interviews.length === 0;
  const quickStats = [interviews.length, stats.interviewAverage === null ? "—" : `${stats.interviewAverage}/10`, resumeChecks.length, roadmapDone];
  let recommendation = { title: "Start a mock interview to establish your baseline.", href: "/interview", action: "Start interview", icon: "✳" };
  if (interviews.length && stats.interviewAverage !== null && stats.interviewAverage < 6) recommendation = { title: "Practice a STAR answer to strengthen your interview score.", href: "/interview", action: "Practice STAR answers", icon: "◉" };
  else if (interviews.length && !resumeChecks.length) recommendation = { title: "Run a Resume Check against a role you want.", href: "/resume", action: "Check my resume", icon: "▤" };
  else if (missingSkills.length) recommendation = { title: `Start week one of your roadmap with ${missingSkills[0]}.`, href: typeof skillData.role === "string" ? `/roadmap/role/${skillData.role.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}` : "/roadmap", action: "Open my roadmap", icon: "↗" };
  else if (!interviews.length) recommendation = { title: "Start a mock interview to establish your baseline.", href: "/interview", action: "Start interview", icon: "✳" };
  else if (!resumeChecks.length) recommendation = { title: "Run a Resume Check against a role you want.", href: "/resume", action: "Check my resume", icon: "▤" };
  const readinessLine = stats.readiness >= 75 ? "Your preparation is building momentum. Keep your progress going." : stats.readiness >= 40 ? "You are making progress. One focused session can move you forward." : "Every practice session is a fresh step toward your next opportunity.";
  const todayTip = dailyTips[getDayIndex(now) % dailyTips.length];
  const savedDates = [...interviews.map((session) => session.created_at).filter((date): date is string => Boolean(date)), ...activities.map((activity) => activity.created_at)];
  const activityDateSet = new Set(savedDates.map((date) => new Date(date).toDateString()));
  const todayDate = new Date(now); todayDate.setHours(0, 0, 0, 0);
  const streakCursor = new Date(todayDate);
  if (!activityDateSet.has(streakCursor.toDateString())) streakCursor.setDate(streakCursor.getDate() - 1);
  let currentStreak = 0;
  while (activityDateSet.has(streakCursor.toDateString())) { currentStreak++; streakCursor.setDate(streakCursor.getDate() - 1); }
  const sortedActivityDates = [...activityDateSet].map((date) => new Date(date)).sort((a, b) => a.getTime() - b.getTime());
  let longestStreak = 0; let rollingStreak = 0; let previousDate: Date | null = null;
  for (const date of sortedActivityDates) { if (previousDate && Math.round((date.getTime() - previousDate.getTime()) / 86400000) === 1) rollingStreak++; else rollingStreak = 1; longestStreak = Math.max(longestStreak, rollingStreak); previousDate = date; }
  const heatmapStart = new Date(todayDate); heatmapStart.setDate(heatmapStart.getDate() - heatmapStart.getDay() - 77);
  const heatmapCells = Array.from({ length: 84 }, (_, index) => { const date = new Date(heatmapStart); date.setDate(date.getDate() + index); const count = savedDates.filter((value) => new Date(value).toDateString() === date.toDateString()).length; return { date, count }; });
  const mondayOffset = (todayDate.getDay() + 6) % 7; const weekStart = new Date(todayDate); weekStart.setDate(weekStart.getDate() - mondayOffset);
  const weeklyInterviewCount = interviews.filter((session) => session.created_at && new Date(session.created_at) >= weekStart).length;
  const weeklyResumeCount = resumeChecks.filter((activity) => new Date(activity.created_at) >= weekStart).length;
  const savedGoalActivity = activities.find((activity) => activity.type === "weekly_goal");
  const savedGoalData = savedGoalActivity ? objectData(savedGoalActivity.data) : {};
  const weeklyGoal = Number.isFinite(Number(savedGoalData.interviews)) && Number(savedGoalData.interviews) > 0 && Number.isFinite(Number(savedGoalData.resumeChecks)) && Number(savedGoalData.resumeChecks) > 0 ? { interviews: Number(savedGoalData.interviews), resumeChecks: Number(savedGoalData.resumeChecks) } : null;
  const totalAnswers = interviews.flatMap((session) => answerScores(session.answers));
  const languageSlugs = new Set(interviewTracks.filter((track) => track.group === "language").map((track) => track.slug));
  const skillChecked = activities.some((activity) => activity.type === "skill_gap");
  const roadmapStarted = activities.some((activity) => activity.type === "roadmap_task");
  const languageExplored = interviews.some((session) => Boolean(session.role && languageSlugs.has(session.role))) || activities.some((activity) => activity.type === "language_topic");
  const badges = [
    { name: "First interview", kind: "interview", earned: interviews.length >= 1, requirement: "Complete one mock interview." },
    { name: "5 interviews", kind: "five", earned: interviews.length >= 5, requirement: "Complete five mock interviews." },
    { name: "First resume check", kind: "resume", earned: resumeChecks.length >= 1, requirement: "Run your first Resume Check." },
    { name: "Score 8 or higher", kind: "score", earned: totalAnswers.some((score) => score >= 8), requirement: "Earn 8 or higher on an interview answer." },
    { name: "7-day streak", kind: "streak", earned: longestStreak >= 7, requirement: "Practice on seven consecutive days." },
    { name: "Roadmap started", kind: "roadmap", earned: roadmapStarted, requirement: "Complete a first roadmap task." },
    { name: "Skill check done", kind: "skill", earned: skillChecked, requirement: "Save a Skill Gaps check." },
    { name: "Language explored", kind: "language", earned: languageExplored, requirement: "Practice a language or technology track." },
  ];
  const earnedBadges = badges.filter((badge) => badge.earned).length;
  const questionEntries = interviewTracks.flatMap((track) => (interviewQuestions[track.slug] ?? []).map((question) => ({ track, question })));
  const questionOfDay = questionEntries[getDayIndex(now) % questionEntries.length];
  const profileName = typeof user?.user_metadata?.full_name === "string" ? user.user_metadata.full_name.trim() : typeof user?.user_metadata?.name === "string" ? user.user_metadata.name.trim() : "";
  const profileItems = [
    { label: "Name in profile", complete: Boolean(profileName), href: "/dashboard#profile" },
    { label: "Target role chosen", complete: typeof skillData.role === "string" && Boolean(skillData.role), href: "/skills" },
    { label: "At least one interview", complete: interviews.length > 0, href: "/interview" },
    { label: "At least one resume check", complete: resumeChecks.length > 0, href: "/resume" },
    { label: "At least one skill check", complete: skillChecked, href: "/skills" },
  ];
  const profilePercent = Math.round(profileItems.filter((item) => item.complete).length / profileItems.length * 100);

  return <WorkspaceLayout email={user?.email ?? ""}><main className="container dashboard">
    <div className="dash-heading"><div><span className="section-kicker">Your workspace</span><h1>{name ? `Welcome, ${name.split(" ")[0]}` : "Your next step starts here"}</h1><p>Pick a place to focus. We’ll help you move forward.</p></div></div>
    <section className="overview-hero"><div className="overview-hero-copy"><span className="section-kicker">A little progress adds up</span><h2>{readinessLine}</h2><p>Your next practice session is ready when you are.</p><Link className="overview-primary-button" href="/interview">Continue practice <span aria-hidden="true">→</span></Link></div><svg className="overview-hero-art" viewBox="0 0 220 142" role="img" aria-label="Stacked blue tiles illustrating steady career progress"><rect x="22" y="22" width="60" height="60" rx="14" fill="#bae6fd"/><rect x="77" y="12" width="60" height="60" rx="14" fill="#7dd3fc"/><rect x="132" y="27" width="60" height="60" rx="14" fill="#38bdf8"/><rect x="55" y="76" width="60" height="54" rx="14" fill="#38bdf8"/><rect x="110" y="76" width="60" height="54" rx="14" fill="#1e3a8a"/><path d="m42 52 13 13 21-24M96 42l11 11 20-21M151 58l10 10 17-20" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/></svg></section>
    <div className="overview-insight-grid">
      <section className="overview-card overview-readiness"><div className="overview-card-heading"><span className="section-label">YOUR READINESS</span><h2>Readiness at a glance</h2></div><ReadinessDonut score={stats.readiness} interview={stats.interviewAverage} resume={stats.resumeScore} roadmap={stats.roadmapPercent} empty={!interviews.length && !resumeChecks.length && !activities.some((activity) => activity.type === "roadmap_task")}/></section>
      <section className="overview-card overview-next-step"><div className="overview-card-heading"><span className="section-label">RECOMMENDED FOR YOU</span><h2>Your next best step</h2></div><div className="overview-recommendation"><span className="overview-recommendation-icon" aria-hidden="true">{recommendation.icon}</span><div><h3>{recommendation.title}</h3>{noInterviewData && <p>Take one small step today and build from there.</p>}</div></div>{noInterviewData && <GridIllustration/>}<Link className="overview-primary-button" href={recommendation.href}>{recommendation.action} <span aria-hidden="true">→</span></Link></section>
    </div>
    <section className="overview-quick-stats" aria-label="Quick statistics">{statMeta.map((meta, index) => { const series = [interviewDays, scoreDays, resumeDays, roadmapDays][index]; const present = index === 0 ? interviews.length > 0 : index === 1 ? stats.interviewAverage !== null : index === 2 ? resumeChecks.length > 0 : roadmapDone > 0; return <Link className={`overview-card overview-stat-card stat-${meta.color}`} href={meta.href} key={meta.label}><span className="overview-stat-label">{meta.label}</span><strong>{quickStats[index]}</strong><Sparkline values={series} label={`${meta.label} for the last seven days`} empty={!present}/>{!present && <span className="overview-stat-empty">No activity yet</span>}{!present && <span className="overview-stat-action">Get started →</span>}</Link>; })}</section>
    <div className="overview-insight-grid overview-lower-insights">
      <section className="overview-card overview-activity"><div className="overview-card-heading"><span className="section-label">LAST 7 DAYS</span><h2>Weekly activity</h2></div><WeeklyChart counts={activityDays} empty={chartEmpty}/>{chartEmpty && <EmptyHint text="Your weekly activity will appear here after your first session." href="/interview" label="Start practicing"/>}</section>
      <section className="overview-card overview-skill-focus"><div className="overview-card-heading"><span className="section-label">BASED ON YOUR SKILL GAPS</span><h2>Skill focus</h2></div>{missingSkills.length ? <div className="overview-skill-list">{missingSkills.slice(0, 3).map((skill, index) => <div className="overview-skill-row" key={skill}><div><span>{skill}</span><small>{index === 0 ? "Top focus" : `Priority ${index + 1}`}</small></div><span className="overview-skill-track"><i style={{ width: `${100 - index * 23}%` }}/></span></div>)}</div> : <EmptyHint text="Run a Skill Gap check to see your focus areas." href="/skills" label="Check skill gaps"/>}</section>
    </div>
    <section className="overview-track-section"><div className="overview-card-heading"><span className="section-label">READY WHEN YOU ARE</span><h2>Track suggestions</h2></div>{suggestions.length ? <div className="overview-track-row">{suggestions.map((track, index) => <article className="overview-card overview-track-card" key={track.slug}><span className={`overview-track-dot track-dot-${index}`}/><div><h3>{track.name}</h3><p>{track.summary}</p></div><Link href="/interview">Start <span aria-hidden="true">→</span></Link></article>)}</div> : <div className="overview-card"><EmptyHint text="You have practiced every available track. Choose one to review your skills." href="/interview" label="Browse all tracks"/></div>}</section>
    {!configured && <p className="not-configured">Connect your Supabase project to enable sign in. Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to <code>.env.local</code>, then restart the app.</p>}
    <section><div className="section-heading"><span className="section-label">01 / 05</span><h2>Career services</h2><p>Everything you need to prepare for your next opportunity.</p></div><div className="feature-grid">{features.map((item, index)=><Link className="feature-card feature-card-link" href={item.href} key={item.title}><div className="card-top"><div className={`feature-icon overview-module-icon module-${moduleColors[index]}`}><span aria-hidden="true">{item.title === "Mock Interview" ? "✳" : item.title === "Resume Check" ? "▤" : item.title === "Skill Gaps" ? "◉" : item.title === "Roadmap" ? "↗" : "✦"}</span></div><span className="coming-label">Open</span></div><h3>{item.title}</h3><p>{item.detail}</p><span className="dashboard-card-stat">{item.title === "Progress" ? `${stats.readiness}% readiness` : item.title === "Mock Interview" ? `${interviews.length} ${interviews.length === 1 ? "session" : "sessions"}` : item.title === "Resume Check" ? resumeChecks.length ? `${resumeChecks.length} checks run` : "Not started" : item.title === "Skill Gaps" ? missingSkills.length ? `${missingSkills.length} skills to build` : "Not started" : roadmapDone ? `${roadmapDone} tasks done` : "Not started"}</span></Link>)}</div></section>
    <section className="overview-quick-actions" aria-label="Quick actions"><Link href="/interview"><span aria-hidden="true">✳</span>Start interview</Link><Link href="/resume"><span aria-hidden="true">▤</span>Check resume</Link><Link href="/roadmap"><span aria-hidden="true">↗</span>Open roadmap</Link><Link href="/progress"><span aria-hidden="true">◉</span>View progress</Link></section>
    <div className="overview-insight-grid overview-extra-grid">
      <section className="overview-card overview-heatmap-card"><div className="overview-card-heading"><span className="section-label">CONSISTENCY</span><h2>Activity heatmap</h2></div><div className="heatmap-scroll"><div className="heatmap-day-labels"><span>Sun</span><span>Tue</span><span>Thu</span><span>Sat</span></div><div className="activity-heatmap" role="grid" aria-label="Activity in the last 12 weeks">{heatmapCells.map(({ date, count }, index) => { const level = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 5 ? 3 : 4; return <span role="gridcell" aria-label={`${date.toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" })}: ${count} activities`} title={`${date.toLocaleDateString("en", { month: "short", day: "numeric" })} · ${count} ${count === 1 ? "activity" : "activities"}`} className={`heatmap-cell heatmap-level-${level}`} key={`${date.toDateString()}-${index}`}/>; })}</div></div>{activityDateSet.size === 0 && <EmptyHint text="Your practice history will build here day by day." href="/interview" label="Start practicing"/>}<div className="heatmap-legend"><span>Less</span>{[0,1,2,3,4].map((level)=><i className={`heatmap-cell heatmap-level-${level}`} key={level}/>)}<span>More</span></div><div className="streak-summary"><p><strong>{currentStreak}</strong> day current streak</p><p><strong>{longestStreak}</strong> day longest streak</p></div></section>
      <WeeklyGoalCard goal={weeklyGoal} interviewCount={weeklyInterviewCount} resumeCount={weeklyResumeCount}/>
    </div>
    <section className="overview-card overview-achievements"><div className="overview-card-heading"><span className="section-label">MILESTONES</span><h2>Achievements <small>{earnedBadges} / {badges.length} earned</small></h2></div>{earnedBadges === 0 && <EmptyHint text="Your first achievement is one practice session away." href="/interview" label="Start an interview"/>}<div className="achievement-grid">{badges.map((badge) => <article className={`achievement-tile${badge.earned ? " is-earned" : " is-locked"}`} key={badge.name}><div className="achievement-icon-wrap"><BadgeIcon kind={badge.kind} earned={badge.earned}/></div><h3>{badge.name}</h3><p>{badge.earned ? "Achievement earned." : badge.requirement}</p></article>)}</div></section>
    <div className="overview-insight-grid overview-extra-grid"><section className="overview-card question-day-card"><div className="overview-card-heading"><span className="section-label">DAILY PRACTICE PROMPT</span><h2>Question of the day</h2></div><span className="question-track-name">{questionOfDay.track.name} · {questionOfDay.question.category}</span><p className="question-day-text">{questionOfDay.question.text}</p><Link className="overview-primary-button" href={`/interview?track=${questionOfDay.track.slug}`}>Practice this <span aria-hidden="true">→</span></Link></section><FocusTimerCard/></div>
    <div className="overview-insight-grid overview-extra-grid"><section id="profile" className="overview-card profile-completeness"><div className="overview-card-heading"><span className="section-label">YOUR SETUP</span><h2>Profile completeness</h2></div><div className="profile-completeness-top"><strong>{profilePercent}%</strong><div className="profile-meter"><i style={{ width: `${profilePercent}%` }}/></div></div><ul>{profileItems.map((item) => <li key={item.label}><span className={item.complete ? "profile-check is-complete" : "profile-check"}>{item.complete ? "✓" : "○"}</span><Link href={item.href}>{item.label}</Link></li>)}</ul>{profilePercent < 100 && <EmptyHint text="Complete a few details to personalize your workspace." href={profileItems.find((item) => !item.complete)?.href ?? "/skills"} label="Continue setup"/>}</section><ShareProgressCard readiness={stats.readiness} interviews={interviews.length} badges={earnedBadges} hasData={savedDates.length > 0}/></div>
    <section className="overview-tip-strip"><span className="overview-tip-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M9 18h6m-5 3h4m-2-20a7 7 0 0 0-4 12.75c.55.38 1 1.1 1 1.75h6c0-.65.45-1.37 1-1.75A7 7 0 0 0 12 1Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg></span><div><span className="section-label">DAILY TIP</span><p>{todayTip}</p></div></section>
  </main></WorkspaceLayout>;
}
