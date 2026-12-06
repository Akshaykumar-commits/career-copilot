export const interviewQuestions = {
  "Frontend Developer": [
    "How would you make a web page work well on phones and computers?",
    "What happens when a user clicks a button in a React app?",
    "How do you find and fix a bug in a web page?",
    "How would you make a website easier to use for everyone?",
    "Tell me about a project where you built a user interface.",
  ],
  "Backend Developer": [
    "What happens when a browser sends a request to a server?",
    "How would you design an API for a list of products?",
    "How do you handle errors in a backend service?",
    "What is a database index, and when might you use one?",
    "Tell me about a backend feature you have built or studied.",
  ],
  "Data Analyst": [
    "How would you check a dataset for missing or incorrect values?",
    "What is the difference between a mean and a median?",
    "How would you explain a chart's main finding to a non-technical person?",
    "How would you use SQL to find the number of orders per customer?",
    "Tell me about a time you used data to answer a question.",
  ],
  "Software Engineer (service company)": [
    "How would you clarify a requirement that is not fully explained?",
    "How do you decide what to work on first when deadlines are close?",
    "What would you do if a teammate disagreed with your technical approach?",
    "How do you test a change before sharing it with a client?",
    "Tell me how you would explain a technical delay to a client.",
  ],
} as const;

export type InterviewRole = keyof typeof interviewQuestions;

export type InterviewAnswer = {
  question: string;
  answer: string;
};

export type InterviewSessionSummary = {
  id: string;
  role: string;
  created_at: string;
};
