"use client";

import Link from "next/link";
import { useState } from "react";
import { useToast } from "@/components/toast-provider";
import { saveActivity } from "@/app/activities/actions";
import { languageRoadmaps, type LanguageLevel, type LanguageRoadmap, type LanguageTopic } from "@/lib/language-roadmaps";

const topicId = (slug: string, level: string, title: string) => `${slug}:${level}:${title}`;
const relatedSlugs: Record<string, string[]> = {
  python: ["sql", "javascript"], java: ["kotlin", "csharp"], c: ["cpp", "rust"], cpp: ["c", "rust"], javascript: ["typescript", "nodejs"], typescript: ["javascript", "nodejs"], nodejs: ["javascript", "typescript"], go: ["rust", "java"], rust: ["c", "cpp"], sql: ["python", "javascript"], csharp: ["java", "kotlin"], php: ["javascript", "sql"], kotlin: ["java", "csharp"],
};

export function LanguageRoadmapView({ roadmap, completedTopicIds }: { roadmap: LanguageRoadmap; completedTopicIds: string[] }) {
  const toast = useToast();
  const [completed, setCompleted] = useState(() => new Set(completedTopicIds));
  const [saving, setSaving] = useState(false);
  const allTopics = roadmap.levels.flatMap((item) => item.topics.map((topic) => ({ level: item.name, topic })));
  const doneCount = allTopics.filter(({ level, topic }) => completed.has(topicId(roadmap.slug, level, topic.title))).length;
  const progress = Math.round(doneCount / allTopics.length * 100);
  const related = (relatedSlugs[roadmap.slug] ?? []).map((slug) => languageRoadmaps.find((item) => item.slug === slug)).filter((item): item is LanguageRoadmap => Boolean(item));

  async function toggle(level: LanguageLevel["name"], title: string) {
    const id = topicId(roadmap.slug, level, title);
    const before = completed;
    const next = new Set(before);
    const checked = !next.has(id);
    if (checked) next.add(id); else next.delete(id);
    setCompleted(next); setSaving(true);
    try {
      const result = await saveActivity("language_topic", { slug: roadmap.slug, level, topicTitle: title, completed: checked });
      if (result.error) { setCompleted(before); toast(result.error, "error"); }
      else toast(checked ? "Topic completed." : "Topic unchecked.");
    } catch { setCompleted(before); toast("Could not save this topic update.", "error"); }
    finally { setSaving(false); }
  }

  function renderTopic(level: LanguageLevel["name"], item: LanguageTopic, side: "left" | "right") {
    const done = completed.has(topicId(roadmap.slug, level, item.title));
    return <div className={`mindmap-topic-branch on-${side}`} key={item.title}><svg viewBox="0 0 100 48" preserveAspectRatio="none" aria-hidden="true"><path d={side === "left" ? "M100 0 C76 0 73 24 0 24" : "M0 0 C24 0 27 24 100 24"}/></svg><button type="button" role="checkbox" aria-checked={done} aria-label={`${done ? "Mark incomplete" : "Mark complete"}: ${item.title}`} className={`mindmap-topic${done ? " is-done" : ""}`} disabled={saving} onClick={() => void toggle(level, item.title)}><span><strong>{item.title}</strong><small>{item.description}</small></span><i aria-hidden="true">{done ? "✓" : ""}</i></button></div>;
  }

  return <div className="language-mindmap-layout">
    <aside className="language-mindmap-sidebar language-mindmap-left" aria-label="Roadmap guide">
      <section className="language-side-card"><h2>Key topics</h2><div className="mindmap-legend-sample"><span className="mindmap-legend-node"/>Topic to learn</div><div className="mindmap-legend-sample"><span className="mindmap-legend-project"/>Project idea</div></section>
      <section className="language-side-card"><h2>Who this path is for</h2><p className="mindmap-audience">A step-by-step path for learners who want to understand {roadmap.name}, practice the fundamentals, and build useful projects.</p></section>
      <section className="language-side-card"><h2>Related roadmaps</h2><ul className="language-related-list">{related.map((item) => <li key={item.slug}><Link href={`/roadmap/${item.slug}`}>{item.name}<span aria-hidden="true">→</span></Link></li>)}</ul></section>
    </aside>

    <main className="language-mindmap-chart"><header className="language-mindmap-title"><span className="section-kicker">Learning path</span><h1>{roadmap.name}</h1><p>{roadmap.summary}</p></header>{roadmap.levels.map((level, levelIndex) => {
      const midpoint = Math.ceil(level.topics.length / 2);
      const leftTopics = level.topics.slice(0, midpoint);
      const rightTopics = level.topics.slice(midpoint);
      return <section className="mindmap-level" key={level.name}><h2 className="mindmap-level-node"><span>Level {levelIndex + 1}</span>{level.name}</h2><div className="mindmap-topic-grid"><div className="mindmap-topic-side left-topics">{leftTopics.map((item) => renderTopic(level.name, item, "left"))}</div><div className="mindmap-topic-side right-topics">{rightTopics.map((item) => renderTopic(level.name, item, "right"))}</div></div><article className="mindmap-project-node"><span>Practice project</span><h3>{level.project.title}</h3><p>{level.project.description}</p></article></section>;
    })}</main>

    <aside className="language-mindmap-sidebar language-mindmap-progress" aria-label="Learning progress"><section className="language-side-card"><span className="section-kicker">Your progress</span><h2>{doneCount} of {allTopics.length}</h2><p>topics complete</p><div className="language-progress-track" role="progressbar" aria-label="Language roadmap topic progress" aria-valuemin={0} aria-valuemax={allTopics.length} aria-valuenow={doneCount}><span style={{ width: `${progress}%` }}/></div><strong className="mindmap-progress-percent">{progress}%</strong><Link className="roadmap-back-link mindmap-back-link" href="/roadmap">← Back to roadmaps</Link></section></aside>
  </div>;
}
