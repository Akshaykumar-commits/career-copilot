export type RoadmapTask = { id: string; week: number; kind: "Learn" | "Practice" | "Build"; skill: string; description: string };

const verbs = {
  Learn: (skill: string) => `Learn the basics of ${skill} from a short guide or lesson.`,
  Practice: (skill: string) => `Complete a focused ${skill} exercise and note what was difficult.`,
  Build: (skill: string) => `Add a small ${skill} example to a project you can show.`,
};

export function buildRoadmap(missingSkills: string[]): RoadmapTask[] {
  if (!missingSkills.length) return [];
  return Array.from({ length: 4 }, (_, week) => {
    const skill = missingSkills[week % missingSkills.length];
    return (["Learn", "Practice", "Build"] as const).map((kind) => ({ id: `w${week + 1}-${kind.toLowerCase()}-${skill.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, week: week + 1, kind, skill, description: verbs[kind](skill) }));
  }).flat();
}
