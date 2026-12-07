import { languageRoadmaps } from "@/lib/language-roadmaps";
import { skillProfiles } from "@/lib/skills";
import { interviewTracks } from "@/lib/tracks";

export type QuestionCategory = "Behavioral" | "Technical" | "Situational";
export type InterviewQuestion = { text: string; category: QuestionCategory; strongAnswerHint: string };

const behaviorPrompts = [
  (name: string) => ({ text: `Tell me about a time you learned something difficult while working toward a ${name} goal.`, strongAnswerHint: "Give the context, your responsibility, the steps you took, and what changed." }),
  (name: string) => ({ text: `Describe a ${name} project where you had to balance a deadline with doing careful work.`, strongAnswerHint: "Explain the tradeoff, how you prioritized, how you communicated, and the outcome." }),
  (name: string) => ({ text: `Tell me about an unexpected result or mistake in your ${name} work and how you responded.`, strongAnswerHint: "Be clear about what happened, what you owned, what you changed, and what you learned." }),
];
const roleTechnical = [
  (skill: string) => ({ text: `How would you apply ${skill} to solve a realistic problem in this role?`, strongAnswerHint: `Explain the core idea behind ${skill}, when it fits, and how you would check that your solution works.` }),
  (skill: string) => ({ text: `What common mistake can happen when using ${skill}, and how would you prevent it?`, strongAnswerHint: `Name a likely failure, describe a prevention or test, and explain how you would diagnose it.` }),
  (skill: string) => ({ text: `If a teammate asked you to review their use of ${skill}, what would you look for first?`, strongAnswerHint: `Mention correctness, maintainability, edge cases, and evidence from a test or measurement.` }),
];
const languageTechnical = [
  (name: string, topic: string) => ({ text: `Explain how ${topic} works in ${name}, and give an example of when you would use it.`, strongAnswerHint: `Define ${topic} plainly, show a small use case, and mention one important boundary or tradeoff.` }),
  (name: string, topic: string) => ({ text: `What problem does ${topic} help solve when writing ${name} code?`, strongAnswerHint: `Connect ${topic} to a practical coding problem and describe how you would verify the result.` }),
  (name: string, topic: string) => ({ text: `How would you debug a bug involving ${topic} in a ${name} program?`, strongAnswerHint: `Describe a reproducible example, the tools or checks you would use, and how you would confirm the fix.` }),
  (name: string, topic: string) => ({ text: `What is one design choice to consider when using ${topic} with ${name}?`, strongAnswerHint: `Compare a reasonable option with an alternative and explain the effect on correctness or clarity.` }),
];
const roleSituations = [
  (name: string) => ({ text: `A task for a ${name} project is missing key details, but work is due soon. How would you move forward?`, strongAnswerHint: "Clarify the highest-risk unknowns, state assumptions, agree on scope, and share progress early." }),
  (name: string) => ({ text: `A change in a ${name} project passes a quick check but causes a problem in another area. What would you do?`, strongAnswerHint: "Contain the impact, reproduce the issue, coordinate with affected people, and verify a safe fix." }),
];
const languageSituation = (name: string) => ({ text: `You inherit a small ${name} program that works on one example but fails on others. How would you improve it?`, strongAnswerHint: "Collect failing examples, inspect assumptions and edge cases, add tests, then make a focused change." });

function buildQuestions() {
  const result: Record<string, InterviewQuestion[]> = {};
  for (const track of interviewTracks) {
    const behavior = behaviorPrompts.map((make) => ({ ...make(track.name), category: "Behavioral" as const }));
    if (track.group === "role") {
      const profile = skillProfiles.find((item) => item.name === track.name);
      const skills = profile?.skills ?? [];
      const selectedSkills = [skills[0]?.name, skills[8]?.name, skills[12]?.name].filter((value): value is string => Boolean(value));
      const technical = roleTechnical.map((make, index) => ({ ...make(selectedSkills[index] ?? track.name), category: "Technical" as const }));
      const situations = roleSituations.map((make) => ({ ...make(track.name), category: "Situational" as const }));
      result[track.slug] = [...behavior, ...technical, ...situations];
    } else {
      const roadmap = languageRoadmaps.find((item) => item.slug === track.slug)!;
      const topicList = [roadmap.levels[0].topics[0].title, roadmap.levels[1].topics[0].title, roadmap.levels[2].topics[0].title, roadmap.levels[1].topics[2].title];
      const technical = languageTechnical.map((make, index) => ({ ...make(track.name, topicList[index]), category: "Technical" as const }));
      result[track.slug] = [...behavior, ...technical, { ...languageSituation(track.name), category: "Situational" as const }];
    }
  }
  return result;
}

export const interviewQuestions = buildQuestions();
export type InterviewTrackSlug = keyof typeof interviewQuestions;
export type InterviewRole = InterviewTrackSlug;
export type InterviewDimensions = { length: number; structure: number; specificity: number; keywords: number; clarity: number };
export type InterviewAnswer = { question: string; category: QuestionCategory; answer: string; score: number; dimensions: InterviewDimensions; matchedKeywords: string[]; fillerCount: number; hedgingCount: number; tips?: string[] };
export type InterviewSessionSummary = { id: string; role: string; created_at: string; answers: unknown };
