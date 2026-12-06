"use client";

import { useEffect, useState, type CSSProperties, type KeyboardEvent } from "react";
import Link from "next/link";
import { Arrow, Brand } from "@/components/brand";
import { DotMatrixVisual } from "@/components/dot-matrix-visual";
import { HeroInterviewDemo } from "@/components/hero-interview-demo";
import { Icon } from "@/components/icons";
import { SiteNav } from "@/components/site-nav";

const services = [
  { title: "Mock Interview", heading: "Practice real interview questions, one at a time.", description: "Choose a role and company type. The AI asks questions one by one, and you answer in text.", shape: "speech" as const },
  { title: "Resume Check", heading: "See how your resume matches the job.", description: "Paste a job description and upload your resume. The app shows a match score and the exact keywords you’re missing.", shape: "document" as const },
  { title: "Skill Gaps", heading: "Know which skills you’re missing.", description: "Pick a target role, and the app compares it with your skills. Gaps are ranked by importance so you know what to learn first.", shape: "bars" as const },
  { title: "Personal Roadmap", heading: "Follow a weekly plan built for you.", description: "Your gaps turn into a week-by-week plan with practice tasks and free learning resources. Follow a rhythm that fits the time you have.", shape: "path" as const },
  { title: "Progress Tracking", heading: "Watch your readiness grow.", description: "Scores, streaks, and readiness build up over time, so you can see you’re improving every week. Small wins make it easier to keep going.", shape: "trend" as const },
];

const tiles = [
  { icon: "target" as const, title: "Aptitude Practice", copy: "Build confidence with focused aptitude practice." },
  { icon: "chat" as const, title: "Coding Round Prep", copy: "Practice the problem-solving skills roles ask for." },
  { icon: "spark" as const, title: "Company-wise Prep", copy: "Get ready for the roles and teams you’re aiming for." },
  { icon: "chat" as const, title: "Voice Interviews", copy: "Practice speaking through your answers." },
];

const steps = [
  { number: "01", title: "Sign up", copy: "Create your account and pick a role to work toward." },
  { number: "02", title: "Practice and check", copy: "Try an interview and see where your resume can improve." },
  { number: "03", title: "Follow your plan", copy: "Use weekly tasks to build skills and track progress." },
];

export default function Home() {
  const [toast, setToast] = useState("");
  const [expandedStep, setExpandedStep] = useState<number | null>(null);
  const [activeStep, setActiveStep] = useState(-1);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      const newlyVisible = entries.filter((entry) => entry.isIntersecting).map((entry) => Number((entry.target as HTMLElement).dataset.stepIndex));
      if (newlyVisible.length) setActiveStep((current) => Math.max(current, ...newlyVisible));
    }, { threshold: 0.45 });
    document.querySelectorAll<HTMLElement>(".step-item[data-step-index]").forEach((step) => observer.observe(step));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const onCardKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setToast("Coming soon. We'll let you know when it's ready.");
    }
  };

  return <div className="site-shell">
    <SiteNav/>
      <section className="hero-area">
        <div className="container hero-layout"><div className="hero-content"><h1><span>Practice interviews.</span><span>Fix your resume.</span><span>Get placed.</span></h1><p>Build confidence for interviews, sharpen your resume, and follow a clear plan to your first job.</p><div className="hero-actions"><Link className="button button-primary" href="/login">Get started <Arrow/></Link><a className="button button-outline" href="#services">See services</a></div></div><div className="hero-visual"><HeroInterviewDemo/></div></div>
      </section>

    <main>
      <section className="trust-strip" aria-label="Career Copilot highlights"><div className="trust-pills">{["Placement-ready", "Campus-first", "Feedback in seconds", "Free to start"].map(label=><span className="trust-pill" key={label}>{label}</span>)}</div></section>

      {services.map((service,index)=><section className="service-section" id={index === 0 ? "services" : undefined} key={service.title}><div className={`container service-layout ${index % 2 === 1 ? "service-reverse" : ""}`}><div className="service-copy"><span className="section-label">0{index+1} / 05 — {service.title}</span><h3>{service.heading}</h3><p>{service.description}</p><Link className="button button-primary try-button" href="/login">Try it <Arrow/></Link></div><div className="service-visual"><DotMatrixVisual shape={service.shape} serviceIndex={index+1}/></div></div></section>)}

      <section className="feature-section"><div className="container"><div className="section-intro"><span className="section-label">More</span><h2>More coming soon.</h2></div><div className="tile-grid">{tiles.map(tile=><article className="tool-tile" key={tile.title} role="button" tabIndex={0} onClick={()=>setToast("Coming soon. We'll let you know when it's ready.")} onKeyDown={onCardKeyDown}><span className="tile-arrow" aria-hidden="true">↗</span><span className="feature-icon-square"><Icon name={tile.icon} size={27}/></span><h3>{tile.title}</h3><p>{tile.copy}</p><span className="soon-tag">Soon</span></article>)}</div></div></section>

      <section className="split-section container"><div className="split-copy"><span className="section-label">A clearer next step</span><h2>Know exactly what to fix next.</h2><p>See which skills matter for your target role and where you can focus. A ranked view helps you choose what to learn first.</p><a className="text-link" href="#how-it-works">See how it works <span aria-hidden="true">→</span></a></div><div className="split-summary-card"><span>Target role</span><strong>Frontend developer</strong><p>Skills to focus on next</p><ul><li>Testing</li><li>TypeScript</li><li>Accessibility</li></ul></div></section>

      <section className="how-section" id="how-it-works"><div className="container"><span className="section-label">How it works</span><h2 className="how-title">How it works</h2><div className="steps-grid" style={{ "--steps-progress": `${Math.max(0, activeStep) * 50}%` } as CSSProperties}>{steps.map((step,index)=><article className={`step-item${activeStep >= index ? " step-active" : ""}`} key={step.number} data-step-index={index} role="button" tabIndex={0} aria-expanded={expandedStep === index} onClick={()=>setExpandedStep(expandedStep === index ? null : index)} onKeyDown={(event)=>{if(event.key === "Enter" || event.key === " "){event.preventDefault();setExpandedStep(expandedStep === index ? null : index);}}}><span className="step-number">{step.number}</span><h3>{step.title}</h3><p>{step.copy}</p><p className="step-extra" hidden={expandedStep !== index}>Use this step to keep your preparation moving forward.</p></article>)}</div></div></section>

      <section className="closing-section"><div className="container closing-panel"><h2>Ready when you are.</h2><Link className="button button-primary" href="/login">Get started <Arrow/></Link></div></section>
    </main>

    <footer className="footer" id="resources"><div className="container footer-columns"><div className="footer-column"><span>Product</span><a href="#services">Services</a><a href="#how-it-works">How it works</a></div><div className="footer-column"><span>Students</span><Link href="/login">Log in</Link><Link href="/login">Sign up</Link></div><div className="footer-column" id="for-colleges"><span>Company</span><a href="#for-colleges">About</a><a href="#for-colleges">Contact</a></div><div className="footer-column"><span>Resources</span><a href="#resources">Help</a><a href="#resources">Privacy</a></div></div><div className="container footer-bottom"><Brand/><span>Built for students preparing for placements.</span></div></footer>
    {toast && <div className="site-toast" role="status" aria-live="polite">{toast}</div>}
  </div>;
}
