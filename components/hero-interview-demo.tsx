"use client";

import { useEffect, useState } from "react";

const question = "Tell me about a time you solved a difficult problem.";
const answer = "I broke it into smaller steps, checked my assumptions, and shared the result with my team.";
const cycle = 8000;

export function HeroInterviewDemo() {
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      setElapsed(cycle);
      return;
    }
    if (paused) return;
    const timer = window.setInterval(() => setElapsed((current) => current + 40 >= cycle ? 0 : current + 40), 40);
    return () => window.clearInterval(timer);
  }, [paused, reducedMotion]);

  const questionLength = reducedMotion || elapsed >= 1950 ? question.length : Math.floor(elapsed / 38);
  const answerStart = 2250;
  const answerLength = reducedMotion ? answer.length : elapsed < answerStart ? 0 : Math.min(answer.length, Math.floor((elapsed - answerStart) / 28));
  const clarityVisible = reducedMotion || elapsed >= 5000;
  const pause = () => { if (!reducedMotion) setPaused(true); };
  const resume = () => setPaused(false);

  return <div className="hero-demo" tabIndex={0} aria-label="Animated sample interview. Pauses on hover or keyboard focus." onMouseEnter={pause} onMouseLeave={resume} onFocus={pause} onBlur={resume}>
    <div className="hero-demo-top"><span className="demo-avatar" aria-hidden="true">AI</span><span>Mock interview</span><i aria-hidden="true"/></div>
    <div className="demo-message demo-question"><span>AI interviewer</span><p>{question.slice(0, questionLength)}</p></div>
    <div className={`demo-message demo-answer${answerLength > 0 ? " demo-message-visible" : ""}`}><span>Your answer</span><p>{answer.slice(0, answerLength)}</p></div>
    <div className={`clarity-chip${clarityVisible ? " clarity-chip-visible" : ""}`}><span aria-hidden="true">✓</span> Clarity 8/10</div>
  </div>;
}
