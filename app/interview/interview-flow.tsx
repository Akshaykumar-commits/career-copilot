"use client";

import Link from "next/link";
import { useState } from "react";
import { interviewQuestions, type InterviewAnswer, type InterviewRole, type InterviewSessionSummary } from "@/lib/questions";
import { saveInterviewSession } from "./actions";

const roles = Object.keys(interviewQuestions) as InterviewRole[];

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export function InterviewFlow({ initialSessions }: { initialSessions: InterviewSessionSummary[] }) {
  const [role, setRole] = useState<InterviewRole | null>(null);
  const [step, setStep] = useState<"role" | "questions" | "summary">("role");
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<InterviewAnswer[]>([]);
  const [sessions, setSessions] = useState(initialSessions);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function start(roleChoice: InterviewRole) {
    setRole(roleChoice);
    setQuestionIndex(0);
    setAnswers([]);
    setError("");
    setStep("questions");
  }

  async function nextQuestion(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!role) return;
    const form = new FormData(event.currentTarget);
    const answer = String(form.get("answer") ?? "").trim();
    if (!answer) {
      setError("Write an answer before moving to the next question.");
      return;
    }
    const updatedAnswers = [...answers, { question: interviewQuestions[role][questionIndex], answer }];
    setAnswers(updatedAnswers);
    setError("");
    if (questionIndex < 4) {
      setQuestionIndex(questionIndex + 1);
      return;
    }
    setSaving(true);
    const result = await saveInterviewSession(role, updatedAnswers);
    setSaving(false);
    if (result.error) setError(result.error);
    else if (result.sessions) setSessions(result.sessions);
    setStep("summary");
  }

  return <section className="interview-card" aria-live="polite">
    <Link className="interview-back" href="/dashboard">← Dashboard</Link>
    {step === "role" && <><span className="section-kicker">Mock interview · Step 1 of 3</span><h1>Choose a role to practice</h1><p className="interview-description">Pick a role and work through five interview questions at your own pace.</p><div className="interview-role-list">{roles.map((item) => <button className="button interview-role-button" type="button" key={item} onClick={() => start(item)}>{item}<span aria-hidden="true">→</span></button>)}</div></>}
    {step === "questions" && role && <><span className="section-kicker">{role} · Step 2 of 3</span><h1>Practice your answer</h1><p className="interview-progress">Question {questionIndex + 1} of 5</p><div className="interview-progress-track" role="progressbar" aria-valuemin={1} aria-valuemax={5} aria-valuenow={questionIndex + 1}><span style={{ width: `${((questionIndex + 1) / 5) * 100}%` }}/></div><p className="interview-question">{interviewQuestions[role][questionIndex]}</p><form onSubmit={nextQuestion}><label className="field interview-answer-label" htmlFor="interview-answer">Your answer<textarea id="interview-answer" name="answer" rows={7} autoFocus required placeholder="Take a moment and write your answer…"/></label>{error && <p className="alert" role="alert">{error}</p>}<button className="button interview-primary" type="submit" disabled={saving}>{saving ? "Saving session…" : questionIndex === 4 ? "Finish interview" : "Next question"}</button></form></>}
    {step === "summary" && <><span className="section-kicker">Mock interview · Step 3 of 3</span><h1>Practice complete</h1><p className="interview-description">You answered {answers.length} of 5 questions for {role}.</p>{error && <p className="alert" role="alert">{error}</p>}<button className="button interview-primary" type="button" onClick={() => { setStep("role"); setRole(null); setAnswers([]); setQuestionIndex(0); setError(""); }}>Try again</button><div className="interview-history"><h2>Recent sessions</h2>{sessions.length ? <ul>{sessions.map((session) => <li key={session.id}><span>{session.role}</span><time dateTime={session.created_at}>{formatDate(session.created_at)}</time></li>)}</ul> : <p>Your completed interviews will appear here.</p>}</div></>}
  </section>;
}
