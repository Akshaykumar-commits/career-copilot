"use client";

type ServiceKey = "interview" | "resume" | "skills" | "roadmap" | "progress";

export function ServiceVisual({ kind }: { kind: ServiceKey }) {
  if (kind === "interview") return <div className="visual-panel interview-panel" aria-label="Preview of an interview practice conversation">
    <div className="mock-window"><div className="mock-window-head"><span className="window-dots"><i/><i/><i/></span><span>Practice session</span><span className="live-tag">LIVE</span></div>
      <div className="chat-row"><span className="chat-avatar">AI</span><div className="chat-bubble"><small>QUESTION 03</small><p>Tell me about a project you’re proud of and the impact it made.</p></div></div>
      <div className="answer-bubble"><small>YOUR ANSWER</small><p>I built a campus event app that helped student clubs manage registrations…</p></div>
      <div className="chat-feedback"><span className="feedback-dot"/> Clear example <span className="feedback-score">Clarity 8/10</span></div>
    </div>
  </div>;

  if (kind === "resume") return <div className="visual-panel resume-panel" aria-label="Resume match score and keyword preview">
    <div className="resume-card"><div className="resume-top"><span className="mini-kicker">RESUME MATCH</span><span className="match-chip">Strong match</span></div><div className="resume-score-row"><div className="score-ring"><div><strong>82</strong><small>/100</small></div></div><div><strong className="score-title">Good alignment</strong><p>Here are a few ways to improve your match.</p></div></div><div className="keyword-title">KEYWORDS TO ADD</div><div className="keyword-list"><span>REST APIs</span><span>Unit testing</span><span>Agile</span></div><div className="resume-lines"><i/><i/><i/></div></div>
  </div>;

  if (kind === "skills") return <div className="visual-panel skills-panel" aria-label="Ranked skill gap bar chart">
    <div className="skills-card"><div className="visual-heading"><div><span className="mini-kicker">TARGET ROLE</span><strong>Frontend developer</strong></div><span className="role-icon">↗</span></div><div className="bar-chart"><div className="bar-row"><span>React</span><div><i style={{width:"88%"}}/></div><b>Strong</b></div><div className="bar-row"><span>Testing</span><div><i style={{width:"54%"}}/></div><b className="bar-gap">Build</b></div><div className="bar-row"><span>TypeScript</span><div><i style={{width:"39%"}}/></div><b className="bar-gap">Focus</b></div><div className="bar-row"><span>Accessibility</span><div><i style={{width:"66%"}}/></div><b>Growing</b></div></div><div className="chart-foot"><span/> Skill match based on your target role</div></div>
  </div>;

  if (kind === "roadmap") return <div className="visual-panel roadmap-panel" aria-label="Weekly learning roadmap timeline">
    <div className="roadmap-card"><div className="visual-heading"><div><span className="mini-kicker">YOUR 4-WEEK PLAN</span><strong>Build interview confidence</strong></div><span className="plan-count">3 / 12</span></div><div className="timeline"><div className="timeline-item done"><span className="checkmark">✓</span><div><strong>Refresh JavaScript basics</strong><small>Week 1 · 3 practice tasks</small></div><span className="task-state">DONE</span></div><div className="timeline-item active"><span className="timeline-bullet">2</span><div><strong>Practice data structures</strong><small>Week 2 · Free learning links</small></div><span className="task-state">NEXT</span></div><div className="timeline-item"><span className="timeline-bullet">3</span><div><strong>Try a mock interview</strong><small>Week 3 · 2 practice sessions</small></div></div><div className="timeline-item"><span className="timeline-bullet">4</span><div><strong>Review and refine</strong><small>Week 4 · Track your progress</small></div></div></div></div>
  </div>;

  return <div className="visual-panel progress-panel" aria-label="Interview score progress line chart">
    <div className="progress-card"><div className="visual-heading"><div><span className="mini-kicker">READINESS OVER TIME</span><strong>Your progress</strong></div><span className="range-label">4 WEEKS⌄</span></div><div className="progress-stat"><strong>78%</strong><span>+12% this month</span></div><div className="line-chart"><div className="chart-gridlines"><i/><i/><i/></div><svg viewBox="0 0 480 160" role="img" aria-label="Readiness rose steadily from 42 percent to 78 percent"><path className="chart-area" d="M0 126 C34 119 46 108 78 112 S128 120 158 91 S207 100 240 75 S289 83 320 62 S366 78 398 43 S451 49 480 20 V160 H0Z"/><path className="chart-line" d="M0 126 C34 119 46 108 78 112 S128 120 158 91 S207 100 240 75 S289 83 320 62 S366 78 398 43 S451 49 480 20"/><circle cx="480" cy="20" r="6" className="chart-point"/></svg></div><div className="chart-axis"><span>WEEK 1</span><span>WEEK 2</span><span>WEEK 3</span><span>WEEK 4</span></div></div>
  </div>;
}
