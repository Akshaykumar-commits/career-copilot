import { languageRoadmaps } from "@/lib/language-roadmaps";

export type TrackGroup = "role" | "language";
export type InterviewTrack = { slug: string; name: string; group: TrackGroup; summary: string };

const roleTracks: InterviewTrack[] = [
  { slug: "frontend-developer", name: "Frontend Developer", group: "role", summary: "Practice building accessible, responsive interfaces for the web." },
  { slug: "backend-developer", name: "Backend Developer", group: "role", summary: "Practice APIs, data systems, reliability, and service design." },
  { slug: "full-stack-developer", name: "Full Stack Developer", group: "role", summary: "Practice connecting user interfaces, services, and databases." },
  { slug: "data-analyst", name: "Data Analyst", group: "role", summary: "Practice turning datasets into clear, useful findings." },
  { slug: "data-scientist", name: "Data Scientist", group: "role", summary: "Practice statistical reasoning, modeling, and communicating results." },
  { slug: "machine-learning-engineer", name: "Machine Learning Engineer", group: "role", summary: "Practice preparing, evaluating, and shipping ML systems." },
  { slug: "software-engineer-service-company", name: "Software Engineer (service company)", group: "role", summary: "Practice programming fundamentals and client-focused delivery." },
  { slug: "devops-engineer", name: "DevOps Engineer", group: "role", summary: "Practice automating releases and operating dependable services." },
  { slug: "cloud-engineer", name: "Cloud Engineer", group: "role", summary: "Practice designing secure, resilient cloud infrastructure." },
  { slug: "qa-testing-engineer", name: "QA / Testing Engineer", group: "role", summary: "Practice planning tests and finding defects before release." },
  { slug: "cybersecurity-analyst", name: "Cybersecurity Analyst", group: "role", summary: "Practice identifying threats and protecting systems and data." },
  { slug: "mobile-app-developer", name: "Mobile App Developer", group: "role", summary: "Practice building useful, reliable apps for mobile devices." },
  { slug: "ui-ux-designer", name: "UI / UX Designer", group: "role", summary: "Practice researching needs and shaping clear product experiences." },
];

const languageTracks: InterviewTrack[] = languageRoadmaps.map((roadmap) => ({ slug: roadmap.slug, name: roadmap.name, group: "language", summary: roadmap.summary }));

export const interviewTracks: InterviewTrack[] = [...roleTracks, ...languageTracks];
export const roleTracksList = interviewTracks.filter((track) => track.group === "role");
export const languageTracksList = interviewTracks.filter((track) => track.group === "language");
export const trackBySlug = Object.fromEntries(interviewTracks.map((track) => [track.slug, track])) as Record<string, InterviewTrack>;
