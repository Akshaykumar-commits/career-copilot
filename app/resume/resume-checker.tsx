"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { useToast } from "@/components/toast-provider";
import { saveActivity } from "@/app/activities/actions";
import { objectData, type ActivityRecord } from "@/lib/career-data";

const stopWords = new Set("about above after again against all also and any are because been before being between both but can could did does doing down during each few for from further had has have having here how into its itself just more most other our out over own same should some such than that the their them then there these they this those through too under until very was were what when where which while who will with would your you job role team work using used use ability experience strong including required preferred looking skills skill candidate responsibilities qualification".split(/\s+/));
const termList = (value: string) => value.toLowerCase().match(/[a-z][a-z0-9+#.-]{1,}/g) ?? [];
const strongVerbs = new Set("built developed designed led improved reduced increased automated deployed created delivered analyzed implemented launched managed tested streamlined resolved organized wrote optimized migrated maintained presented coordinated researched configured collaborated introduced generated measured documented supported established integrated reviewed conducted planned upgraded secured saved".split(" "));
const checks = ["Summary or Profile", "Experience", "Education", "Skills", "Projects"];
const supportedExtensions = new Set(["txt", "md", "rtf", "pdf", "doc", "docx", "odt", "png", "jpg", "jpeg", "webp", "gif", "bmp", "tif", "tiff"]);
const extensionOf = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";

function stripRtf(value: string) {
  return value.replace(/\\'[0-9a-f]{2}/gi, " ").replace(/\\(par|line|tab)\b ?/gi, " ").replace(/\\[a-z]+-?\d* ?/gi, " ").replace(/[{}]/g, " ").replace(/\\\\/g, "\\").replace(/\\[{}]/g, " ").replace(/\s+/g, " ").trim();
}

async function extractFileText(file: File, extension: string, onProgress: (progress: number) => void) {
  if (extension === "txt" || extension === "md") return await file.text();
  if (extension === "rtf") return stripRtf(await file.text());
  if (extension === "docx") { const mammoth = await import("mammoth"); const parsed = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() }); return parsed.value; }
  if (extension === "odt") throw new Error("This file type is not supported yet. Try PDF, DOCX, TXT, or an image.");
  if (extension === "pdf") {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
    const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const output: string[] = [];
    let worker: Awaited<ReturnType<(typeof import("tesseract.js"))["createWorker"]>> | null = null;
    try {
      for (let pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
        const page = await pdf.getPage(pageNo);
        const content = await page.getTextContent();
        const pageText = content.items.map((item) => "str" in item ? item.str : "").join(" ").trim();
        if (pageText) output.push(pageText);
        else {
          const viewport = page.getViewport({ scale: 1.8 }); const canvas = document.createElement("canvas");
          canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
          const context = canvas.getContext("2d"); if (!context) throw new Error("This PDF page could not be prepared for text recognition.");
          await page.render({ canvas, canvasContext: context, viewport }).promise;
          const image = await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("This PDF page could not be prepared for text recognition.")), "image/png"));
          if (!worker) { const tesseract = await import("tesseract.js"); worker = await tesseract.createWorker("eng", 1, { logger: (message) => { if (message.status === "recognizing text") onProgress(Math.round(((pageNo - 1) / pdf.numPages + message.progress / pdf.numPages) * 100)); } }); }
          const recognized = await worker.recognize(image); output.push(recognized.data.text);
        }
        onProgress(Math.round(pageNo / pdf.numPages * 100));
      }
      return output.join("\n");
    } finally { if (worker) await worker.terminate(); }
  }
  const tesseract = await import("tesseract.js");
  const worker = await tesseract.createWorker("eng", 1, { logger: (message) => { if (message.status === "recognizing text") onProgress(Math.round(message.progress * 100)); } });
  try { const result = await worker.recognize(file); return result.data.text; } finally { await worker.terminate(); }
}

function analyze(resume: string, description: string) {
  const frequency = new Map<string, number>();
  termList(description).forEach((term) => { if (!stopWords.has(term)) frequency.set(term, (frequency.get(term) ?? 0) + 1); });
  const keywords = [...frequency].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 20).map(([term, count]) => ({ term, count }));
  const resumeTerms = new Set(termList(resume));
  const matched = keywords.filter(({ term }) => resumeTerms.has(term));
  const missing = keywords.filter(({ term }) => !resumeTerms.has(term));
  const keywordScore = keywords.length ? Math.round(matched.reduce((sum, item) => sum + item.count, 0) / keywords.reduce((sum, item) => sum + item.count, 0) * 100) : 0;
  const sectionStatus = checks.map((name) => ({ name, present: name === "Summary or Profile" ? /\b(summary|profile|objective)\b/i.test(resume) : new RegExp(`\\b${name.toLowerCase()}\\b`, "i").test(resume) }));
  const sectionsScore = Math.round(sectionStatus.filter((item) => item.present).length / checks.length * 100);
  const hasEmail = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(resume);
  const hasPhone = /(?:\+?\d[\d\s().-]{7,}\d)/.test(resume);
  const contactScore = (Number(hasEmail) + Number(hasPhone)) * 50;
  const lines = resume.split(/\r?\n/);
  const bulletLines = lines.filter((line) => /^\s*(?:[-*•]\s+|\d+[.)]\s+)/.test(line));
  const actionLines = bulletLines.filter((line) => { const verb = line.replace(/^\s*(?:[-*•]\s+|\d+[.)]\s+)/, "").match(/^[A-Za-z]+/)?.[0]?.toLowerCase(); return Boolean(verb && strongVerbs.has(verb)); });
  const actionVerbCount = actionLines.length;
  const actionVerbScore = Math.min(100, Math.round(actionVerbCount / 5 * 100));
  const metricCount = bulletLines.reduce((count, line) => count + (line.match(/\b\d+(?:\.\d+)?\s?(?:%|percent|k|m|users?|customers?|hours?|days?|weeks?|months?|years?|ms)?\b/gi) ?? []).length, 0);
  const metricsScore = Math.min(100, Math.round(metricCount / 5 * 100));
  const wordCount = resume.trim().split(/\s+/).filter(Boolean).length;
  const longLines = lines.filter((line) => line.length > 140).length;
  const hasTable = /\|.+\||(?:\+[-=]{3,}\+)|(?:\t.{2,}\t)/.test(resume);
  const hasBullets = bulletLines.length > 0;
  const lengthScore = wordCount < 150 ? Math.max(0, Math.round(wordCount / 150 * 100)) : wordCount > 800 ? Math.max(0, 100 - Math.ceil((wordCount - 800) / 80) * 10) : 100;
  const formatScore = Math.max(0, 100 - Math.min(60, longLines * 20) - (hasTable ? 30 : 0) - (!hasBullets ? 35 : 0));
  const lengthFormatScore = Math.round((lengthScore + formatScore) / 2);
  const breakdown = [
    { name: "Keyword match", weight: 40, result: keywordScore }, { name: "Sections", weight: 15, result: sectionsScore }, { name: "Contact details", weight: 10, result: contactScore },
    { name: "Action verbs", weight: 15, result: actionVerbScore }, { name: "Metrics", weight: 15, result: metricsScore }, { name: "Length and formatting", weight: 5, result: lengthFormatScore },
  ];
  const score = Math.round(breakdown.reduce((sum, item) => sum + item.weight * item.result / 100, 0));
  const suggestions: string[] = [];
  if (missing.length) suggestions.push(`Update the Skills or Experience section with ${missing.slice(0, 2).map((item) => item.term).join(" and ")}, which appear in the job description.`);
  for (const section of sectionStatus.filter((item) => !item.present)) { if (suggestions.length >= 5) break; suggestions.push(`Add a ${section.name === "Summary or Profile" ? "Summary or Profile" : section.name} section with relevant details for this role.`); }
  if ((!hasEmail || !hasPhone) && suggestions.length < 5) suggestions.push(`Add a ${!hasEmail ? "professional email address" : "phone number"} in the contact details at the top.`);
  if (actionVerbCount < 3 && suggestions.length < 5) suggestions.push("Rewrite the first word of experience bullets with clear action verbs such as built, improved, automated, or led.");
  if (metricCount < 3 && suggestions.length < 5) suggestions.push("Add numbers or percentages to experience bullets to show the scale or result of your work.");
  if (wordCount < 150 && suggestions.length < 5) suggestions.push(`Expand the resume from ${wordCount} words with relevant project and experience details; aim for at least 150 words.`);
  else if (wordCount > 800 && suggestions.length < 5) suggestions.push(`Tighten the resume from ${wordCount} words by removing repeated or unrelated details.`);
  if (longLines || hasTable || !hasBullets) { if (suggestions.length < 5) suggestions.push(longLines ? "Split long lines into short, scannable bullets." : hasTable ? "Replace table-based layout with simple headings and bullet points." : "Format experience and project accomplishments as bullet points."); }
  const extraTips = [
    `In the Experience section, connect one ${matched[0]?.term ?? "relevant skill"} example to a clear outcome.`,
    "In the Skills section, put the job's most relevant tools near the beginning.",
    "Review each bullet for a clear action, scope, and result that a recruiter can scan quickly.",
    "Make the opening profile name the role you are targeting and the experience most relevant to it.",
    "Check that project descriptions explain what you built and who or what it helped.",
  ];
  for (const tip of extraTips) { if (suggestions.length >= 5) break; if (!suggestions.includes(tip)) suggestions.push(tip); }
  return { score, matched: matched.map((item) => item.term), missing: missing.map((item) => item.term), breakdown, sectionStatus, contact: { hasEmail, hasPhone }, actionVerbCount, metricCount, wordCount, formatting: { longLines, hasTable, hasBullets }, suggestions: suggestions.slice(0, 5) };
}

function HistoryChart({ history }: { history: ActivityRecord[] }) {
  const values = [...history].reverse().map((item, index) => ({ date: item.created_at ?? "", score: Number(objectData(item.data).score), x: history.length < 2 ? 50 : 8 + index * 84 / (history.length - 1) })).filter((item) => Number.isFinite(item.score));
  if (!values.length) return null;
  const polyline = values.map((item) => `${item.x},${92 - item.score * .82}`).join(" ");
  return <section className="resume-history-chart"><h3>Recent check scores</h3><svg viewBox="0 0 100 100" role="img" aria-label="Resume check score history from zero to one hundred"><line x1="8" y1="10" x2="8" y2="92"/><line x1="8" y1="92" x2="92" y2="92"/>{values.length > 1 && <polyline points={polyline} />}{values.map((item) => <circle key={`${item.date}-${item.x}`} cx={item.x} cy={92 - item.score * .82} r="1.8"><title>{new Date(item.date).toLocaleDateString()}: {item.score}/100</title></circle>)}</svg></section>;
}

export function ResumeChecker({ history: initialHistory }: { history: ActivityRecord[] }) {
  const toast = useToast();
  const [resume, setResume] = useState(""); const [description, setDescription] = useState("");
  const [result, setResult] = useState<ReturnType<typeof analyze> | null>(null); const [error, setError] = useState(""); const [saving, setSaving] = useState(false);
  const [history, setHistory] = useState(initialHistory);
  const [fileDetails, setFileDetails] = useState<{ type: string; characters: number } | null>(null);
  const [extracting, setExtracting] = useState(false); const [extractProgress, setExtractProgress] = useState(0);
  async function loadFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget; const file = input.files?.[0]; if (!file) return;
    setError(""); setResult(null);
    if (file.size > 10 * 1024 * 1024) { setError("This file is over 10 MB. Choose a smaller file or paste your resume text above."); input.value = ""; return; }
    const extension = extensionOf(file.name);
    if (!supportedExtensions.has(extension)) { setError("This file type is not supported yet. Try PDF, DOCX, TXT, or an image."); input.value = ""; return; }
    if (extension === "doc") { setError("Legacy .doc files are hard to read. Save as .docx or .pdf and upload again."); setFileDetails({ type: ".DOC", characters: 0 }); input.value = ""; return; }
    setExtracting(true); setExtractProgress(0); setFileDetails({ type: `.${extension.toUpperCase()}`, characters: 0 });
    try {
      const extracted = await extractFileText(file, extension, setExtractProgress);
      setFileDetails({ type: `.${extension.toUpperCase()}`, characters: extracted.length });
      if (extracted.trim().length < 50) { setError("We could not read enough text from this file. Try a text-based PDF or paste the text instead."); return; }
      setResume(extracted); toast("Resume text extracted in your browser.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "We could not read this file. Try another file or paste the resume text."); }
    finally { setExtracting(false); setExtractProgress(0); }
  }
  async function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setError(""); if (!resume.trim() || !description.trim()) { setError("Choose a file to upload, or paste your resume text above. Add the job description to run a check."); return; } const analysis = analyze(resume, description); setResult(analysis); setSaving(true); try { const saved = await saveActivity("resume_check", { score: analysis.score, suggestions: analysis.suggestions, breakdown: analysis.breakdown }); if (saved.error) toast(saved.error, "error"); else { toast("Resume check saved."); setHistory([{ type: "resume_check", data: { score: analysis.score, suggestions: analysis.suggestions, breakdown: analysis.breakdown }, created_at: new Date().toISOString() }, ...history].slice(0, 5)); } } catch { toast("Your score is ready, but we could not save this check.", "error"); } finally { setSaving(false); } }
  return <section className="feature-card-panel"><span className="section-kicker">Resume Check</span><h1>Compare your resume with a job</h1><p className="feature-intro">A practical review of keywords, sections, contact details, impact, and formatting.</p><p className="resume-support-note">Your file stays in your browser. Only the score and suggestions are saved.</p><form onSubmit={submit}><label className="field" htmlFor="resume-text">Resume text<textarea id="resume-text" rows={10} value={resume} onChange={(event) => { setResume(event.target.value); setResult(null); }} placeholder="Paste your resume here…"/></label><label className="field upload-label" htmlFor="resume-file">Upload a resume file<input id="resume-file" type="file" accept=".txt,.md,.rtf,.pdf,.doc,.docx,.odt,.png,.jpg,.jpeg,.webp,.gif,.bmp,.tif,.tiff" onChange={loadFile}/><small>Choose a file to upload, or paste your resume text above.</small>{fileDetails && <small>Detected file type: {fileDetails.type} · Characters extracted: {fileDetails.characters}</small>}{extracting && <div className="resume-extract-progress"><div role="progressbar" aria-label="Extracting resume text" aria-valuemin={0} aria-valuemax={100} aria-valuenow={extractProgress}><span style={{ width: `${extractProgress}%` }}/></div><small>Extracting text… {extractProgress}%</small></div>}</label><label className="field" htmlFor="job-text">Job description<textarea id="job-text" rows={10} value={description} onChange={(event) => { setDescription(event.target.value); setResult(null); }} placeholder="Paste the job description here…" required/></label>{error && <p className="alert" role="alert">{error}</p>}<button className="button interview-primary feature-action" type="submit" disabled={saving || extracting}>{saving ? "Saving check…" : extracting ? "Reading file…" : "Check my resume"}</button></form>{result && <div className="resume-results" aria-live="polite"><div className="resume-score"><strong>{result.score}</strong><span>overall score / 100</span></div><p className="chart-caption">This score reflects job keyword fit and resume basics; each category below shows its contribution.</p><div className="resume-breakdown-bars">{result.breakdown.map((item) => <div key={item.name}><span>{item.name} <small>({item.weight}%)</small></span><div className="interview-dimension-track"><i style={{ width: `${item.result}%` }}/></div><strong>{item.result}%</strong><small>{Math.round(item.weight * item.result / 100)} of {item.weight} points</small></div>)}</div><h2>Matched job terms</h2><div className="keyword-pills">{result.matched.length ? result.matched.map((word) => <span className="keyword-pill keyword-matched" key={word}>{word}</span>) : <span>No direct keyword matches yet.</span>}</div><h2>Missing terms, most repeated first</h2><div className="keyword-pills">{result.missing.length ? result.missing.map((word) => <span className="keyword-pill keyword-missing" key={word}>{word}</span>) : <span>All selected job terms appear in your resume.</span>}</div><h2>Sections</h2><div className="resume-check-list">{result.sectionStatus.map((item) => <span key={item.name} className={item.present ? "check-present" : "check-missing"}>{item.present ? "✓" : "!"} {item.name}: {item.present ? "found" : "missing"}</span>)}</div><h2>Contact details</h2><p>Email {result.contact.hasEmail ? "found" : "missing"} · Phone {result.contact.hasPhone ? "found" : "missing"}</p><h2>Impact and formatting</h2><p>{result.actionVerbCount} strong action verbs · {result.metricCount} metrics in bullets · {result.wordCount} words · {result.formatting.longLines} long lines · {result.formatting.hasTable ? "table-like formatting found" : "no table-like formatting detected"} · {result.formatting.hasBullets ? "bullets found" : "no bullets found"}</p><h2>Specific next steps</h2><ul className="suggestion-list">{result.suggestions.map((tip) => <li key={tip}>{tip}</li>)}</ul></div>}<div className="resume-check-history"><h2>Last 5 checks</h2>{history.length ? <><ul>{history.map((item, index) => { const data = objectData(item.data); return <li key={`${item.created_at}-${index}`}><span>{item.created_at ? new Date(item.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "Recent check"}</span><strong>{Number(data.score) || 0}/100</strong></li>; })}</ul><HistoryChart history={history}/></> : <p>Your resume checks will appear here.</p>}</div></section>;
}
