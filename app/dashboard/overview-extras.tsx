"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { saveWeeklyGoal } from "@/app/dashboard/actions";

function GoalRing({ label, current, target, color }: { label: string; current: number; target: number; color: string }) {
  const radius = 30; const circumference = 2 * Math.PI * radius; const ratio = Math.min(1, target > 0 ? current / target : 0);
  return <div className="weekly-goal-ring-wrap"><svg viewBox="0 0 76 76" role="img" aria-label={`${label}: ${Math.min(current, target)} of ${target}`}><circle className="weekly-ring-track" cx="38" cy="38" r={radius}/><circle cx="38" cy="38" r={radius} stroke={color} strokeDasharray={`${circumference * ratio} ${circumference}`} transform="rotate(-90 38 38)"/><text x="38" y="36">{Math.min(current, target)}</text><text className="weekly-ring-caption" x="38" y="48">OF {target}</text></svg><span>{label}</span></div>;
}

export function WeeklyGoalCard({ goal, interviewCount, resumeCount }: { goal: { interviews: number; resumeChecks: number } | null; interviewCount: number; resumeCount: number }) {
  const router = useRouter();
  const [interviews, setInterviews] = useState(goal?.interviews ?? 3);
  const [resumeChecks, setResumeChecks] = useState(goal?.resumeChecks ?? 1);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => { setInterviews(goal?.interviews ?? 3); setResumeChecks(goal?.resumeChecks ?? 1); }, [goal?.interviews, goal?.resumeChecks]);
  const met = interviewCount >= interviews && resumeCount >= resumeChecks;
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setMessage("");
    const result = await saveWeeklyGoal(interviews, resumeChecks);
    setSaving(false);
    if (result.error) { setMessage(result.error); return; }
    setMessage("Weekly goal saved."); router.refresh();
  }
  return <section className="overview-card overview-weekly-goal"><div className="overview-card-heading"><span className="section-label">THIS WEEK</span><h2>Weekly goal</h2></div>
    {!goal && <div className="weekly-goal-empty"><svg className="overview-empty-art" viewBox="0 0 72 48" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><rect x="27" y="3" width="18" height="18" rx="5"/><rect x="51" y="3" width="18" height="18" rx="5"/><rect x="3" y="27" width="18" height="18" rx="5"/><rect x="27" y="27" width="18" height="18" rx="5"/><rect x="51" y="27" width="18" height="18" rx="5"/></svg><p>Choose a weekly target that feels achievable.</p></div>}
    <div className="weekly-goal-rings"><GoalRing label="Interviews" current={interviewCount} target={interviews} color="#2563eb"/><GoalRing label="Resume checks" current={resumeCount} target={resumeChecks} color="#38bdf8"/></div>
    {met && <p className="weekly-goal-met" role="status"><span aria-hidden="true">✓</span> Goal met</p>}
    <form className="weekly-goal-form" onSubmit={(event) => void save(event)}><label>Interviews / week<input type="number" min="1" max="50" value={interviews} onChange={(event) => setInterviews(Math.max(1, Number(event.target.value) || 1))}/></label><label>Resume checks / week<input type="number" min="1" max="50" value={resumeChecks} onChange={(event) => setResumeChecks(Math.max(1, Number(event.target.value) || 1))}/></label><button className="overview-small-button" type="submit" disabled={saving}>{saving ? "Saving…" : "Save weekly goal"}</button></form>
    {message && <p className="weekly-goal-message" role="status">{message}</p>}
  </section>;
}

export function FocusTimerCard() {
  const duration = 25 * 60;
  const [seconds, setSeconds] = useState(duration);
  const [running, setRunning] = useState(false);
  const [muted, setMuted] = useState(false);
  const [finished, setFinished] = useState(false);
  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => setSeconds((current) => Math.max(0, current - 1)), 1000);
    return () => window.clearInterval(interval);
  }, [running]);
  useEffect(() => { if (running && seconds === 0) { setRunning(false); setFinished(true); } }, [running, seconds]);
  useEffect(() => {
    if (!finished || muted) return;
    try {
      const AudioContextClass = window.AudioContext;
      if (!AudioContextClass) return;
      const context = new AudioContextClass();
      const gain = context.createGain(); gain.gain.setValueAtTime(.035, context.currentTime); gain.connect(context.destination);
      [660, 880].forEach((frequency, index) => { const oscillator = context.createOscillator(); oscillator.frequency.value = frequency; oscillator.type = "sine"; oscillator.connect(gain); oscillator.start(context.currentTime + index * .16); oscillator.stop(context.currentTime + index * .16 + .13); });
      window.setTimeout(() => void context.close(), 700);
    } catch { /* Audio is an optional completion cue. */ }
  }, [finished, muted]);
  const circumference = 2 * Math.PI * 43;
  const progress = (duration - seconds) / duration;
  const minutes = String(Math.floor(seconds / 60)).padStart(2, "0"); const remainder = String(seconds % 60).padStart(2, "0");
  return <section className="overview-card overview-focus-timer"><div className="overview-card-heading"><span className="section-label">FOCUSED SESSION</span><h2>Focus timer</h2></div><div className="focus-timer-content"><svg className="focus-timer-ring" viewBox="0 0 100 100" role="img" aria-label={`${minutes} minutes ${remainder} seconds remaining`}><circle className="focus-timer-track" cx="50" cy="50" r="43"/><circle className="focus-timer-value" cx="50" cy="50" r="43" strokeDasharray={`${circumference * progress} ${circumference}`} transform="rotate(-90 50 50)"/><text x="50" y="53">{minutes}:{remainder}</text></svg><p>{finished ? "Session complete. Nice work!" : running ? "Stay with one task until the timer ends." : "Focus on one useful task for 25 minutes."}</p></div>{!running && !finished && <div className="focus-empty-hint"><svg className="overview-empty-art" viewBox="0 0 72 48" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><rect x="27" y="3" width="18" height="18" rx="5"/><rect x="51" y="3" width="18" height="18" rx="5"/><rect x="3" y="27" width="18" height="18" rx="5"/><rect x="27" y="27" width="18" height="18" rx="5"/><rect x="51" y="27" width="18" height="18" rx="5"/></svg><span>Set aside one focused 25-minute session.</span></div>}<div className="focus-timer-actions"><button className="overview-small-button" type="button" disabled={running} onClick={() => { setFinished(false); if (seconds === 0) setSeconds(duration); setRunning(true); }}>{running ? "Running…" : seconds === duration || seconds === 0 ? "Start" : "Resume"}</button><button className="overview-secondary-button" type="button" onClick={() => setRunning(false)} disabled={!running}>Pause</button><button className="overview-secondary-button" type="button" onClick={() => { setRunning(false); setSeconds(duration); setFinished(false); }}>Reset</button><button className="overview-mute-button" type="button" aria-pressed={muted} onClick={() => setMuted((value) => !value)}>{muted ? "Unmute" : "Mute"}</button></div></section>;
}

export function ShareProgressCard({ readiness, interviews, badges, hasData }: { readiness: number; interviews: number; badges: number; hasData: boolean }) {
  const [message, setMessage] = useState("");
  function download() {
    const canvas = document.createElement("canvas"); canvas.width = 1200; canvas.height = 630;
    const context = canvas.getContext("2d");
    if (!context) { setMessage("Your browser could not create the image."); return; }
    const gradient = context.createLinearGradient(0, 0, 1200, 630); gradient.addColorStop(0, "#eef4ff"); gradient.addColorStop(1, "#dbeafe"); context.fillStyle = gradient; context.fillRect(0, 0, 1200, 630);
    context.fillStyle = "#ffffff"; context.beginPath(); context.roundRect(52, 52, 1096, 526, 32); context.fill(); context.strokeStyle = "#e2e8f0"; context.lineWidth = 3; context.stroke();
    context.fillStyle = "#1e3a8a"; context.font = "600 30px Arial"; context.fillText("CAREER COPILOT", 104, 132);
    context.fillStyle = "#0f172a"; context.font = "700 68px Arial"; context.fillText("My progress so far", 104, 238);
    context.fillStyle = "#2563eb"; context.font = "700 108px Arial"; context.fillText(`${readiness}%`, 104, 390);
    context.fillStyle = "#64748b"; context.font = "500 31px Arial"; context.fillText("JOB READINESS", 110, 442);
    context.fillStyle = "#0f172a"; context.font = "600 36px Arial"; context.fillText(`${interviews} interviews completed`, 600, 344); context.fillText(`${badges} badges earned`, 600, 406);
    context.fillStyle = "#94a3b8"; context.font = "400 22px Arial"; context.fillText("A little progress adds up.", 104, 520);
    canvas.toBlob((blob) => { if (!blob) { setMessage("The image could not be downloaded. Please try again."); return; } const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = "career-copilot-progress.png"; anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000); setMessage("Your progress image is ready."); }, "image/png");
  }
  return <section className="overview-card overview-share-card"><div className="overview-card-heading"><span className="section-label">YOUR MILESTONES</span><h2>Share progress</h2></div>{hasData ? <div className="share-preview"><div><span>CAREER COPILOT</span><strong>{readiness}%</strong><small>JOB READINESS</small></div><ul><li>{interviews} interviews completed</li><li>{badges} badges earned</li></ul></div> : <div className="share-empty"><svg className="overview-empty-art" viewBox="0 0 72 48" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><rect x="27" y="3" width="18" height="18" rx="5"/><rect x="51" y="3" width="18" height="18" rx="5"/><rect x="3" y="27" width="18" height="18" rx="5"/><rect x="27" y="27" width="18" height="18" rx="5"/><rect x="51" y="27" width="18" height="18" rx="5"/></svg><p>Your share card will reflect milestones as you make progress.</p></div>}<p>Create a progress image and save it to your device.</p><button className="overview-small-button" type="button" onClick={download}>Download image</button>{message && <span className="share-status" role="status">{message}</span>}</section>;
}
