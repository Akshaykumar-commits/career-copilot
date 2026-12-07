import { buildRoadmap } from "@/lib/roadmap";

export type ActivityRecord = { type: string; data: unknown; created_at?: string };

export function objectData(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

export function answerScores(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return value.map((answer) => Number(objectData(answer).score)).filter((score) => Number.isFinite(score) && score >= 0 && score <= 10);
}

export function sessionScore(value: unknown): number | null {
  const scores = answerScores(value);
  return scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
}

export function latestActivity(activities: ActivityRecord[], type: string): Record<string, unknown> | null {
  const found = activities.find((activity) => activity.type === type);
  return found ? objectData(found.data) : null;
}

export function completedRoadmapTaskIds(activities: ActivityRecord[]) {
  const states = new Map<string, boolean>();
  for (const activity of [...activities].reverse()) {
    if (activity.type !== "roadmap_task") continue;
    const data = objectData(activity.data);
    if (typeof data.taskId === "string") states.set(data.taskId, Boolean(data.completed));
  }
  return new Set([...states].filter(([, complete]) => complete).map(([id]) => id));
}

export function buildDashboardStats(interviews: Array<{ answers: unknown }>, activities: ActivityRecord[]) {
  const scores = interviews.map((session) => sessionScore(session.answers)).filter((score): score is number => score !== null);
  const resumeScores = activities.filter((a) => a.type === "resume_check").map((a) => Number(objectData(a.data).score)).filter(Number.isFinite);
  const skillData = latestActivity(activities, "skill_gap");
  const missing = Array.isArray(skillData?.missingSkills) ? skillData.missingSkills.length : null;
  const tasks = Array.isArray(skillData?.missingSkills) ? buildRoadmap(skillData.missingSkills.filter((skill): skill is string => typeof skill === "string")) : [];
  const completedIds = completedRoadmapTaskIds(activities);
  const doneTasks = tasks.filter((task) => completedIds.has(task.id)).length;
  const totalTasks = tasks.length;
  const roadmapPercent = totalTasks ? Math.round(doneTasks / totalTasks * 100) : skillData ? 100 : 0;
  const readinessParts: Array<[number, number]> = [];
  if (scores.length) readinessParts.push([scores.reduce((a, b) => a + b, 0) / scores.length * 10, .4]);
  if (resumeScores.length) readinessParts.push([resumeScores[0], .3]);
  if (skillData) readinessParts.push([roadmapPercent, .3]);
  const readiness = readinessParts.length ? Math.round(readinessParts.reduce((s, [v, w]) => s + v * w, 0) / readinessParts.reduce((s, [, w]) => s + w, 0)) : 0;
  return { interviews: interviews.length, interviewAverage: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null, resumeChecks: resumeScores.length, resumeScore: resumeScores[0] ?? null, missingSkills: missing, roadmapPercent, doneTasks, readiness };
}

export function calculateStreak(dates: string[], today = new Date()) {
  const days = new Set(dates.map((value) => new Date(value).toISOString().slice(0, 10)));
  let count = 0;
  const cursor = new Date(today);
  cursor.setHours(0, 0, 0, 0);
  if (!days.has(cursor.toISOString().slice(0, 10))) cursor.setDate(cursor.getDate() - 1);
  while (days.has(cursor.toISOString().slice(0, 10))) { count++; cursor.setDate(cursor.getDate() - 1); }
  return count;
}
