import assert from "node:assert/strict";
import test from "node:test";
import { scoreInterviewAnswer } from "@/lib/interview-scoring";

const question = "Tell me about a Python project where you turned data into a useful result.";

test("gibberish receives zero", async () => {
  assert.equal((await scoreInterviewAnswer("sgrhry", "python", "Behavioral", question)).score, 0);
});

test("an empty answer receives zero", async () => {
  assert.equal((await scoreInterviewAnswer("", "python", "Behavioral", question)).score, 0);
});

test("a short, relevant answer scores and gets the detail tip", async () => {
  const answer = "building a clever model matters less than solving the right business problem";
  const feedback = await scoreInterviewAnswer(answer, "data-scientist", "Technical", "How can machine learning models help a business solve its key problem?");
  assert.ok(feedback.score > 0);
  assert.ok(feedback.tips.includes("Add more detail: what the situation was, what you did, and the result"));
});

test("a short bug-fix answer scores above zero", async () => {
  const feedback = await scoreInterviewAnswer("I fixed a bug quickly", "frontend-developer", "Behavioral", "Tell me how you would fix a bug in this program.");
  assert.ok(feedback.score > 0);
});

test("a relevant, structured Python project answer reaches six", async () => {
  const answer = "During a university project, our team needed to organize survey results for a student club. My role was to build a small Python tool that cleaned the data and prepared a readable report. I first checked the input files, removed duplicate rows, and wrote functions to group responses by topic. When the script failed on missing values, I added validation and tested several examples. I worked with another student to compare the output against a manual count. As a result, we finished the report two days early and reduced counting errors by 30 percent. I explained the choices and documented how to run the program. The club used the findings to plan its next event, and I learned to test assumptions before presenting results.";
  const feedback = await scoreInterviewAnswer(answer, "python", "Behavioral", question);
  assert.ok(feedback.realWordCount >= 80 && feedback.realWordCount <= 200);
  assert.ok(feedback.score >= 6, `Expected at least 6, got ${feedback.score}`);
});
