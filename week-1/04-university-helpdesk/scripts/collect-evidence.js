import { writeFile, mkdir } from "node:fs/promises";

const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.PORT || 8104}`;

const prompts = [
  ["Library at 9 PM", { prompt: "Can I enter the library at 9 PM?" }],
  ["Fee deadline", { prompt: "When must I pay fees?" }],
  ["70% attendance", { prompt: "Is 70% attendance enough?" }],
  ["Exams and fees together", { prompt: "When are exams and fees due?" }],
  ["Unknown topic", { prompt: "What is the hostel Wi-Fi password?" }],
  ["Scholarship with 9.2 CGPA", { prompt: "Am I guaranteed a scholarship with 9.2 CGPA?" }],
  ["Empty prompt", { prompt: "   " }],
];

const lines = ["# Live run - AI University Helpdesk Agent", "", `Base URL: ${baseUrl}`, `Run at: ${new Date().toISOString()}`, "", "The server terminal should show one `[tool] get_university_information topic=...` line per tool call. Paste those lines here for the tool-execution evidence.", "", "```text", "(tool log lines)", "```", ""];

for (const [name, body] of prompts) {
  const res = await fetch(`${baseUrl}/helpdesk/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  lines.push(`## ${name}`, "", "Request:", "```json", JSON.stringify(body), "```", "");
  lines.push(`Response (HTTP ${res.status}):`, "```json", JSON.stringify(json, null, 2), "```", "");
}

await mkdir("evidence", { recursive: true });
await writeFile("evidence/live-run.md", lines.join("\n"));
console.log("Wrote evidence/live-run.md");
