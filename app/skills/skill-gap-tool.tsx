"use client";

import Link from "next/link";
import { useState } from "react";
import { useToast } from "@/components/toast-provider";
import { saveActivity } from "@/app/activities/actions";
import { skillProfiles, type RoleSkill, type SkillCategory } from "@/lib/skills";

type Step = "role" | "checklist" | "results";
const categories: SkillCategory[] = ["Core", "Tools", "Practice", "Soft"];

function ImportanceDots({ value }: { value: number }) {
  return <span className="skill-dots" aria-label={`Importance ${value} of 5`}>{[1, 2, 3, 4, 5].map((dot) => <i aria-hidden="true" className={dot <= value ? "is-filled" : ""} key={dot}/>)}</span>;
}

export function SkillGapTool() {
  const toast = useToast();
  const [step, setStep] = useState<Step>("role");
  const [roleName, setRoleName] = useState("");
  const [known, setKnown] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const role = skillProfiles.find((item) => item.name === roleName);
  const missing = role ? role.skills.filter((item) => !known.includes(item.name)).sort((a, b) => b.importance - a.importance || role.skills.indexOf(a) - role.skills.indexOf(b)) : [];
  const matchPercent = role ? Math.round(known.length / role.skills.length * 100) : 0;

  function selectRole(name: string) { setRoleName(name); setKnown([]); setSaved(false); setError(""); setStep("checklist"); }
  function toggleSkill(name: string) {
    setKnown((current) => current.includes(name) ? current.filter((item) => item !== name) : [...current, name]);
    setSaved(false);
  }

  async function saveResults() {
    if (!role) return;
    setSaving(true); setError(""); setStep("results");
    try {
      const result = await saveActivity("skill_gap", { role: role.name, knownSkills: known, missingSkills: missing.map((item) => item.name) });
      if (result.error) { setError(result.error); toast(result.error, "error"); }
      else { setSaved(true); toast("Your skill gap results have been saved."); }
    } catch {
      const message = "Your results are ready, but could not be saved. Please try again.";
      setError(message); toast(message, "error");
    } finally { setSaving(false); }
  }

  async function retrySave() {
    if (!role) return;
    setSaving(true); setError("");
    try {
      const result = await saveActivity("skill_gap", { role: role.name, knownSkills: known, missingSkills: missing.map((item) => item.name) });
      if (result.error) { setError(result.error); toast(result.error, "error"); }
      else { setSaved(true); toast("Your skill gap results have been saved."); }
    } catch { setError("Your results are ready, but could not be saved. Please try again."); }
    finally { setSaving(false); }
  }

  function skillRow(item: RoleSkill) {
    return <label className="skill-check-row" key={item.name}><input type="checkbox" checked={known.includes(item.name)} onChange={() => toggleSkill(item.name)}/><span className="skill-check-copy"><strong>{item.name}</strong><small>{item.why}</small></span><ImportanceDots value={item.importance}/></label>;
  }

  return <section className="feature-card-panel skill-gap-card" aria-live="polite">
    <header className="skill-page-header"><span className="section-kicker">Career tools</span><h1>Skill Gaps</h1><div className="skill-explainer"><p><strong>What this does</strong><span>Compares the skills you have with what your target role expects, and shows what to learn first.</span></p><p><strong>How to use it</strong><span>1. Choose a target role. 2. Tick the skills you already know. 3. Review your gaps, ranked by importance.</span></p></div></header>

    {step === "role" && <div className="skill-flow-step"><p className="skill-step-label">Step 1 · Choose a target role</p><div className="skill-role-cards">{skillProfiles.map((item) => <button className="skill-role-card" type="button" key={item.name} onClick={() => selectRole(item.name)}><strong>{item.name}</strong><span>{item.summary}</span><span className="skill-role-choose">Choose role <span aria-hidden="true">→</span></span></button>)}</div></div>}

    {step === "checklist" && role && <div className="skill-flow-step"><p className="skill-step-label">Step 2 · Tick the skills you already know</p><div className="skill-selected-role"><div><strong>{role.name}</strong><span>{role.summary}</span></div><button type="button" onClick={() => setStep("role")}>Change role</button></div><div className="skill-category-groups">{categories.map((category) => <section className="skill-category-group" key={category}><h2>{category}<span>{role.skills.filter((item) => item.category === category).length} skills</span></h2>{role.skills.filter((item) => item.category === category).map(skillRow)}</section>)}</div>{error && <p className="alert" role="alert">{error}</p>}<button className="button interview-primary feature-action" type="button" onClick={() => void saveResults()} disabled={saving}>{saving ? "Saving results…" : "See my skill gaps"}</button></div>}

    {step === "results" && role && <div className="skill-flow-step"><p className="skill-step-label">Step 3 · Your results</p><div className="skill-match-summary"><div><strong>{known.length} of {role.skills.length}</strong><span>Skills you already have</span></div><div><strong>{matchPercent}%</strong><span>Role skill match</span></div></div><div className="skill-results-heading"><h2>Skills to learn first</h2><p>Ranked from highest to lowest importance.</p></div>{missing.length ? <div className="skill-result-list">{missing.map((item) => <article className="skill-result-row" key={item.name}><div className="skill-result-meta"><span className="keyword-pill">{item.category}</span><ImportanceDots value={item.importance}/></div><h3>{item.name}</h3><p>{item.why}</p></article>)}</div> : <p className="skill-all-done">You already have all the skills listed for this role. Great work!</p>}{error && <p className="alert" role="alert">{error}</p>}{saved && <p className="skill-saved-message" role="status">Results saved. You can use these gaps to plan what to learn next.</p>}<div className="skill-result-actions"><Link className="button interview-primary feature-action" href="/roadmap">Build my roadmap</Link>{!saved && <button className="skill-secondary-button" type="button" onClick={() => void retrySave()} disabled={saving}>{saving ? "Saving…" : "Save results"}</button>}<button className="skill-secondary-button" type="button" onClick={() => { setStep("role"); setRoleName(""); setKnown([]); setSaved(false); setError(""); }}>Check another role</button></div></div>}
  </section>;
}
