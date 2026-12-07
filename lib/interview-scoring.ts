import { skillProfiles } from "@/lib/skills";
import { languageRoadmaps } from "@/lib/language-roadmaps";
import { trackBySlug } from "@/lib/tracks";
import type { InterviewDimensions, InterviewRole } from "@/lib/questions";

const stopWords = new Set("a an and are as at be been but by can did do for from had has have he her hers him his how i if in into is it its me my of on or our she so than that the their them then there these they this to was we were what when where which while who will with you your".split(" "));
const wordTokens = (value: string) => value.toLowerCase().match(/[a-z]+(?:['’][a-z]+)?/g) ?? [];
let englishWordSetPromise: Promise<Set<string>> | null = null;
const getEnglishWordSet = () => englishWordSetPromise ??= import("an-array-of-english-words").then(({ default: words }) => new Set((words as string[]).map((word) => word.toLowerCase())));
const questionKeywords = (value: string, englishWordSet: Set<string>) => new Set(wordTokens(value).filter((word) => !stopWords.has(word) && (englishWordSet.has(word) || technicalWords.has(word))));

function termsForTrack(role: InterviewRole) {
  const track = trackBySlug[role];
  const profile = track?.group === "role" ? skillProfiles.find((item) => item.name === track.name) : null;
  const roadmap = track?.group === "language" ? languageRoadmaps.find((item) => item.slug === role) : null;
  return {
    terms: [...(profile?.skills.map((item) => item.name) ?? []), ...(roadmap?.levels.flatMap((item) => item.topics.map((topic) => topic.title)) ?? [])],
  };
}

const allTechnicalTerms = [...skillProfiles.flatMap((profile) => profile.skills.map((skill) => skill.name)), ...languageRoadmaps.flatMap((roadmap) => roadmap.levels.flatMap((level) => level.topics.map((topic) => topic.title)))];
const technicalWords = new Set(allTechnicalTerms.flatMap((term) => wordTokens(term)));

export async function scoreInterviewAnswer(answer: string, role: InterviewRole, category: string, questionText = "") {
  const englishWordSet = await getEnglishWordSet();
  const tokens = wordTokens(answer);
  const { terms } = termsForTrack(role);
  const trackTerms = new Set(terms.flatMap((term) => wordTokens(term)).filter((word) => !stopWords.has(word)));
  const realTokens = tokens.filter((word) => englishWordSet.has(word) || technicalWords.has(word));
  const zeroDimensions: InterviewDimensions = { length: 0, structure: 0, specificity: 0, keywords: 0, clarity: 0 };
  const fail = (validationMessage: string) => ({ score: 0, dimensions: zeroDimensions, matchedKeywords: [] as string[], fillerCount: 0, hedgingCount: 0, tips: [] as string[], validationMessage, realWordCount: realTokens.length, realWordRatio: tokens.length ? realTokens.length / tokens.length : 0 });
  const realWordRatio = tokens.length ? realTokens.length / tokens.length : 0;
  if (realTokens.length === 0 || realWordRatio < 0.7) return fail("Your answer contains words that do not make sense. Please write a clear answer.");

  const questionSet = questionKeywords(questionText, englishWordSet);
  const relevanceKeywords = new Set([...questionSet, ...trackTerms]);
  const answerSet = new Set(realTokens);
  const relevantMatches = [...relevanceKeywords].filter((word) => answerSet.has(word));
  if (relevantMatches.length < 1) return fail("Your answer does not address the question. Read the question again and answer it directly.");

  const realWords = realTokens.length;
  const length = realWords < 15 ? Math.max(10, Math.round(realWords / 15 * 100)) : realWords <= 200 ? 100 : realWords <= 300 ? Math.max(85, Math.round(100 - (realWords - 200) * 0.05)) : Math.max(75, Math.round(95 - (realWords - 300) * 0.05));
  const normalized = answer.toLowerCase();
  const situationPresent = /\b(when|while|during|situation|project|challenge|problem|at the time)\b/i.test(answer);
  const actionPresent = /\b(i|we)\s+(decided|built|created|used|worked|led|changed|implemented|tested|analyzed|helped|asked|planned|wrote|fixed|designed|started|measured|reviewed|chose|made|developed|improved|reduced|increased)\b/i.test(answer);
  const resultPresent = /\b(as a result|resulted in|outcome|improved|reduced|increased|completed|delivered|saved|grew|cut|raised|reached|achieved)\b/i.test(answer);
  const structure = category === "Behavioral" ? Math.round(([situationPresent, actionPresent, resultPresent].filter(Boolean).length / 3) * 100) : 0;
  const metricCount = (answer.match(/\b\d+(?:\.\d+)?\s?(?:%|percent|seconds?|minutes?|hours?|days?|weeks?|users?|items?|requests?|ms)?\b/gi) ?? []).length;
  const specificity = Math.min(100, metricCount * 35);
  const matchedKeywords = terms.filter((term) => {
    const parts = [...new Set(wordTokens(term).filter((word) => !stopWords.has(word)))];
    return parts.length > 0 && parts.every((part) => answerSet.has(part));
  });
  const keywords = Math.min(100, matchedKeywords.length * 25);
  const fillerCount = (normalized.match(/\b(?:um|like|basically|actually)\b|\byou know\b/g) ?? []).length;
  const hedgingCount = (normalized.match(/\bi think\b|\bmaybe\b|\bi guess\b/g) ?? []).length;
  const sentenceCount = (answer.match(/[.!?]+(?=\s|$)/g) ?? []).length;
  const clarity = Math.max(0, Math.min(100, sentenceCount * 20) - fillerCount * 8 - hedgingCount * 6);
  const dimensions: InterviewDimensions = { length, structure, specificity, keywords, clarity };
  const applicable = category === "Behavioral" ? Object.values(dimensions) : [dimensions.length, dimensions.specificity, dimensions.keywords, dimensions.clarity];
  const score = Math.max(1, Math.min(10, Math.round(applicable.reduce((sum, value) => sum + value, 0) / applicable.length / 10)));
  const weakestDimensions = Object.entries(dimensions).filter(([key]) => (key !== "structure" || category === "Behavioral") && !(realWords < 15 && key === "length")).sort((a, b) => a[1] - b[1]).slice(0, realWords < 15 ? 1 : 2).map(([key]) => key);
  const eligibleTips = [...(realWords < 15 ? ["Add more detail: what the situation was, what you did, and the result"] : []), ...weakestDimensions.map((key) => ({
    length: "Trim repeated details while keeping the key steps and outcome.",
    structure: "Make the situation, your action, and the result clear in separate sentences.",
    specificity: "Add a real number or metric to show the scale or impact of your work.",
    keywords: `Include a relevant skill or topic such as ${terms.find((term) => !answerSet.has(term.toLowerCase())) ?? terms[0] ?? "a track skill"}.`,
    clarity: fillerCount + hedgingCount ? `Reduce filler and hedging; this answer used ${fillerCount} filler words and ${hedgingCount} hedges.` : "Use concise sentences and make the point of each one clear.",
  }[key as keyof InterviewDimensions]))].slice(0, 2);
  return { score, dimensions, matchedKeywords, fillerCount, hedgingCount, tips: eligibleTips, validationMessage: "", realWordCount: realWords, realWordRatio };
}
