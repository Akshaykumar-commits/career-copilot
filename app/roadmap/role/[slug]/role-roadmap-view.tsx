"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useToast } from "@/components/toast-provider";
import { saveActivity } from "@/app/activities/actions";
import type { RoleRoadmap, RoleRoadmapTask } from "@/lib/roadmaps";

const taskId = (role: string, week: number, title: string) => `${role}:${week}:${title}`;
const weekGoals = ["Set a strong foundation", "Connect the core techniques", "Apply your skills to a feature", "Review and share your work"];

export function RoleRoadmapView({ plan, summary, missingSkills, completedTaskIds }: { plan: RoleRoadmap; summary: string; missingSkills: string[] | null; completedTaskIds: string[] }) {
  const toast = useToast();
  const [completed, setCompleted] = useState(() => new Set(completedTaskIds));
  const [saving, setSaving] = useState(false);
  const orderedWeeks = useMemo(() => {
    if (!missingSkills) return plan.weeks;
    const priority = new Map(missingSkills.map((skill, index) => [skill, index]));
    return plan.weeks.map((item) => ({ ...item, tasks: [...item.tasks].sort((a, b) => (priority.get(a.skill) ?? Infinity) - (priority.get(b.skill) ?? Infinity)) }));
  }, [plan, missingSkills]);
  const doneCount = plan.weeks.reduce((count, item) => count + item.tasks.filter((task) => completed.has(taskId(plan.role, item.week, task.title))).length, 0);
  const percent = Math.round(doneCount / 12 * 100);

  async function toggle(week: number, task: RoleRoadmapTask, checked: boolean) {
    const id = taskId(plan.role, week, task.title);
    const before = completed;
    const next = new Set(before);
    if (checked) next.add(id); else next.delete(id);
    setCompleted(next); setSaving(true);
    try {
      const result = await saveActivity("roadmap_task", { role: plan.role, week, taskTitle: task.title, completed: checked });
      if (result.error) { setCompleted(before); toast(result.error, "error"); }
      else toast(checked ? "Roadmap task completed." : "Roadmap task unchecked.");
    } catch { setCompleted(before); toast("Could not save this roadmap update.", "error"); }
    finally { setSaving(false); }
  }

  function trackProgress() {
    const ring = document.getElementById("role-roadmap-progress");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    ring?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
  }

  return <section className="feature-card-panel role-roadmap-page"><header className="role-roadmap-header"><div className="role-roadmap-title"><span className="section-kicker">Role roadmap</span><h1>{plan.role}</h1><p className="feature-intro">{summary}</p><Link className="roadmap-back-link" href="/roadmap">← Back to roadmaps</Link></div><div className="roadmap-ring-wrap" id="role-roadmap-progress"><svg className="roadmap-progress-ring" viewBox="0 0 100 100" role="img" aria-label={`${doneCount} of 12 tasks complete`}><circle cx="50" cy="50" r="42"/><circle className="roadmap-ring-value" cx="50" cy="50" r="42" strokeDasharray={`${percent * 2.64} 264`}/><text x="50" y="55">{percent}%</text></svg><span>{doneCount} of 12 tasks</span></div></header>{missingSkills ? <p className="roadmap-based-pill role-based-label">Based on your skill gaps</p> : <Link className="roadmap-skills-link" href="/skills">Check my skill gaps first</Link>}<div className="role-roadmap-layout"><div className="role-roadmap-chart">{orderedWeeks.map((week, index) => <div className="role-roadmap-segment" key={week.week}><div className={`role-roadmap-weekrow ${index % 2 === 0 ? "branch-left" : "branch-right"}`}><div className="role-week-task-panel">{week.tasks.map((task) => <label className={`role-roadmap-task${completed.has(taskId(plan.role, week.week, task.title)) ? " is-complete" : ""}`} key={task.title}><span className="role-roadmap-task-type">{task.kind}</span><span className="role-roadmap-task-title">{task.title}</span><input type="checkbox" checked={completed.has(taskId(plan.role, week.week, task.title))} disabled={saving} onChange={(event) => void toggle(week.week, task, event.target.checked)} aria-label={`${completed.has(taskId(plan.role, week.week, task.title)) ? "Mark incomplete" : "Mark complete"}: ${task.title}`}/></label>)}</div><div className="role-roadmap-week-node"><span>Week</span><strong>{week.week}</strong></div><div className="role-roadmap-empty" aria-hidden="true"/></div>{index < orderedWeeks.length - 1 && <div className="role-roadmap-checkpoint"><span>{weekGoals[index]}</span></div>}</div>)}</div><aside className="role-roadmap-aside"><section className="role-roadmap-info-card"><h2>About this plan</h2><p>{summary} Work through one week at a time and mark each task when it is complete.</p></section><section className="role-roadmap-info-card"><h2>Legend</h2><ul className="role-roadmap-legend"><li><i className="learn-mark"/>Learn</li><li><i className="practice-mark"/>Practice</li><li><i className="build-mark"/>Build</li><li><i className="checkpoint-mark"/>Checkpoint</li></ul><button className="button role-track-button" type="button" onClick={trackProgress}>Track progress</button></section></aside></div></section>;
}
