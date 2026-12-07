import Link from "next/link";
import { roleRoadmaps } from "@/lib/roadmaps";
import { skillProfiles } from "@/lib/skills";
import { languageRoadmaps } from "@/lib/language-roadmaps";

export function roleSlug(role: string) {
  return role.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function RoadmapTool() {
  return <section className="feature-card-panel roadmap-home-card">
    <header className="roadmap-page-header"><span className="section-kicker">Career tools</span><h1>Roadmap</h1><div className="skill-explainer"><p><strong>What this does</strong><span>Turns your skill gaps into a step-by-step plan, and gives you learning paths for programming languages.</span></p><p><strong>How to use it</strong><span>1. Pick your target role. 2. Follow the weekly steps and tick them off. 3. Use the language library for deeper study.</span></p></div></header>
    <section className="roadmap-role-section"><div className="roadmap-section-title"><div><h2>Role roadmaps</h2><p>Choose a role to open its four-week plan.</p></div></div><div className="roadmap-role-grid">{roleRoadmaps.map((plan) => {
      const profile = skillProfiles.find((item) => item.name === plan.role);
      return <Link scroll href={`/roadmap/role/${roleSlug(plan.role)}`} className="roadmap-role-card" key={plan.role}><strong>{plan.role}</strong><span>{profile?.summary}</span><span className="roadmap-role-cta">View 4-week plan <span aria-hidden="true">→</span></span></Link>;
    })}</div></section>
    <section className="roadmap-language-section"><div className="roadmap-section-title"><div><h2>Language and technology roadmaps</h2><p>Choose a language or technology and follow its learning levels.</p></div></div><div className="roadmap-language-grid">{languageRoadmaps.map((item) => <article className="roadmap-language-card" key={item.slug}><h3>{item.name}</h3><p>{item.summary}</p><Link className="button roadmap-language-button" href={`/roadmap/${item.slug}`}>View roadmap</Link></article>)}</div></section>
  </section>;
}
