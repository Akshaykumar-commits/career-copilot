"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { interviewQuestions, type InterviewAnswer, type InterviewRole, type InterviewSessionSummary } from "@/lib/questions";
import { languageTracksList, roleTracksList, trackBySlug } from "@/lib/tracks";
import { sessionScore, objectData } from "@/lib/career-data";
import { scoreInterviewAnswer } from "@/lib/interview-scoring";
import { useToast } from "@/components/toast-provider";
import { saveInterviewSession } from "./actions";

const dateLabel = (value: string) => new Date(value).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
const trackLabel = (slug: string) => trackBySlug[slug]?.name ?? slug;
const historyAnswers = (value: unknown) => Array.isArray(value) ? value.map((raw) => objectData(raw)).filter((item) => typeof item.question === "string" && typeof item.answer === "string" && typeof item.score === "number") as unknown as InterviewAnswer[] : [];
const hasCurrentScoring = (value: unknown) => Array.isArray(value) && value.length > 0 && value.every((raw) => objectData(raw).scoringVersion === 2);

export function InterviewFlow({ initialSessions, selectedSession }: { initialSessions: InterviewSessionSummary[]; selectedSession?: InterviewSessionSummary | null }) {
  const toast = useToast();
  const initialRole = selectedSession && Object.hasOwn(interviewQuestions, selectedSession.role) ? selectedSession.role as InterviewRole : null;
  const [role, setRole] = useState<InterviewRole | null>(initialRole);
  const [step, setStep] = useState<"role" | "questions" | "summary">(selectedSession ? "summary" : "role");
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<InterviewAnswer[]>(selectedSession ? historyAnswers(selectedSession.answers) : []);
  const [draft, setDraft] = useState("");
  const [feedback, setFeedback] = useState<Awaited<ReturnType<typeof scoreInterviewAnswer>> | null>(null);
  const [sessions, setSessions] = useState(initialSessions);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(120);

  useEffect(() => { if (step !== "questions" || feedback) return; const timer = window.setInterval(() => setSecondsLeft((seconds) => Math.max(0, seconds - 1)), 1000); return () => window.clearInterval(timer); }, [step, questionIndex, feedback]);
  function start(roleChoice: InterviewRole) { setRole(roleChoice); setQuestionIndex(0); setAnswers([]); setDraft(""); setFeedback(null); setError(""); setSecondsLeft(120); setStep("questions"); }

  async function advance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!role) return;
    if (!feedback) { setFeedback(await scoreInterviewAnswer(draft, role, interviewQuestions[role][questionIndex].category, interviewQuestions[role][questionIndex].text)); setError(""); return; }
    const question = interviewQuestions[role][questionIndex];
    const completed = [...answers, { question: question.text, category: question.category, answer: draft.trim(), ...feedback, scoringVersion: 2 }];
    setAnswers(completed); setDraft(""); setFeedback(null); setError(""); setSecondsLeft(120);
    if (questionIndex < 7) { setQuestionIndex(questionIndex + 1); return; }
    setSaving(true);
    try { const result = await saveInterviewSession(role, completed); if (result.error) { setError(result.error); toast(result.error, "error"); } else if (result.sessions) { setSessions(result.sessions); toast("Interview session saved.", "success"); } }
    catch { setError("Your results are ready, but we could not save this session."); toast("Your results are ready, but we could not save this session.", "error"); }
    finally { setSaving(false); setStep("summary"); }
  }

  const average = answers.length ? answers.reduce((sum, answer) => sum + answer.score, 0) / answers.length : 0;
  const strongest = answers.reduce<InterviewAnswer | null>((best, answer) => !best || answer.score > best.score ? answer : best, null);
  const weakest = answers.reduce<InterviewAnswer | null>((worst, answer) => !worst || answer.score < worst.score ? answer : worst, null);
  const averageDimensions = (Object.keys(answers[0]?.dimensions ?? {}) as Array<keyof InterviewAnswer["dimensions"]>).map((key) => ({ key, value: answers.length ? Math.round(answers.reduce((sum, answer) => sum + (answer.dimensions?.[key] ?? 0), 0) / answers.length) : 0 }));
  const practiceNext = [...averageDimensions].sort((a, b) => a.value - b.value).slice(0, 3);
  const pastScore = sessionScore(answers);

  return <main className="container interview-main"><section className={`interview-card${step === "role" ? " interview-track-selection" : ""}`} aria-live="polite">
    {step === "role" && <><span className="section-kicker">Mock interview</span><h1>Choose a track to practice</h1><p className="interview-description">Answer eight behavioral, technical, and situational questions with instant rule-based feedback.</p>{[["Job roles", roleTracksList], ["Languages and technologies", languageTracksList]].map(([heading, tracks]) => <section className="interview-track-group" key={heading as string}><h2>{heading as string}</h2><div className="interview-track-grid">{(tracks as typeof roleTracksList).map((track) => <button className="interview-track-card" type="button" key={track.slug} onClick={() => start(track.slug as InterviewRole)}><strong>{track.name}</strong><span>{track.summary}</span></button>)}</div></section>)}<div className="interview-history"><h2>Last 10 sessions</h2>{sessions.length ? <ul>{sessions.map((session) => <li key={session.id}><span>{trackLabel(session.role)}<small>{dateLabel(session.created_at)}</small>{!hasCurrentScoring(session.answers) && <small>Scored with older rules</small>}</span><strong>{sessionScore(session.answers)?.toFixed(1) ?? "—"}/10</strong><Link href={`/interview?session=${encodeURIComponent(session.id)}`}>View summary</Link></li>)}</ul> : <p>Your completed interviews will appear here.</p>}</div></>}
    {step === "questions" && role && <><span className="section-kicker">{trackLabel(role)} · {interviewQuestions[role][questionIndex].category}</span><h1>Practice your answer</h1><p className="interview-progress">Question {questionIndex + 1} of 8</p><div className="interview-progress-track" role="progressbar" aria-label={`Question ${questionIndex + 1} of 8`} aria-valuemin={1} aria-valuemax={8} aria-valuenow={questionIndex + 1}><span style={{ width: `${((questionIndex + 1) / 8) * 100}%` }}/></div><p className="interview-timer" aria-live="off">Suggested time: {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}</p><p className="interview-question">{interviewQuestions[role][questionIndex].text}</p><form onSubmit={advance}><label className="field interview-answer-label" htmlFor="interview-answer">Your answer<textarea id="interview-answer" name="answer" rows={7} value={draft} onChange={(event) => { setDraft(event.target.value); if (feedback) setFeedback(null); }} placeholder="Take a moment and write your answer…"/></label>{feedback && <div className="interview-feedback">{feedback.validationMessage ? <p className="alert" role="alert">{feedback.validationMessage}</p> : <><strong>Score: {feedback.score}/10</strong><div className="interview-dimension-bars">{Object.entries(feedback.dimensions).map(([name, value]) => <div key={name}><span>{name}</span><div className="interview-dimension-track"><i style={{ width: `${value}%` }}/></div><b>{value}%</b></div>)}</div><p><strong>What a strong answer includes:</strong> {interviewQuestions[role][questionIndex].strongAnswerHint}</p><p><strong>Keywords used:</strong> {feedback.matchedKeywords.join(", ") || "No relevant skill or topic keywords detected yet."}</p><p><strong>Filler words:</strong> {feedback.fillerCount} · <strong>Hedging phrases:</strong> {feedback.hedgingCount}</p><ul>{feedback.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul></>}</div>}{error && <p className="alert" role="alert">{error}</p>}<button className="button interview-primary" type="submit" disabled={saving}>{saving ? "Saving session…" : feedback ? questionIndex === 7 ? "Finish interview" : "Next question" : "Get feedback"}</button></form></>}
    {step === "summary" && <><span className="section-kicker">{selectedSession ? `Past interview · ${trackLabel(selectedSession.role)}` : `Interview summary · ${role ? trackLabel(role) : ""}`}</span><h1>{selectedSession ? "Interview summary" : "Practice complete"}</h1><p className="interview-description">Overall score: <strong>{(selectedSession ? (pastScore ?? 0) : average).toFixed(1)}/10</strong> across {answers.length} answers.</p>{selectedSession && !hasCurrentScoring(selectedSession.answers) && <p className="chart-caption">Scored with older rules.</p>}<div className="interview-summary-chart" role="img" aria-label="Average feedback dimension scores">{averageDimensions.map((item) => <div key={item.key}><span>{item.key}</span><div className="interview-dimension-track"><i style={{ width: `${item.value}%` }}/></div><b>{item.value}%</b></div>)}</div><div className="interview-summary-answers">{strongest && <p><strong>Strongest answer · {strongest.score}/10</strong><span>{strongest.question}</span></p>}{weakest && <p><strong>Weakest answer · {weakest.score}/10</strong><span>{weakest.question}</span></p>}</div>{practiceNext.length > 0 && <div className="practice-next"><h2>Practice these next</h2><ul>{practiceNext.map((item) => <li key={item.key}>{item.key}</li>)}</ul></div>}{error && <p className="alert" role="alert">Your results remain on this screen. {error}</p>}<button className="button interview-primary" type="button" onClick={() => { setStep("role"); setRole(null); setAnswers([]); setQuestionIndex(0); setError(""); }}>Try again</button><div className="interview-history"><h2>Last 10 sessions</h2>{sessions.length ? <ul>{sessions.map((session) => <li key={session.id}><span>{trackLabel(session.role)}<small>{dateLabel(session.created_at)}</small>{!hasCurrentScoring(session.answers) && <small>Scored with older rules</small>}</span><strong>{sessionScore(session.answers)?.toFixed(1) ?? "—"}/10</strong><Link href={`/interview?session=${encodeURIComponent(session.id)}`}>View summary</Link></li>)}</ul> : <p>Your completed interviews will appear here.</p>}</div></>}
  </section></main>;
}
