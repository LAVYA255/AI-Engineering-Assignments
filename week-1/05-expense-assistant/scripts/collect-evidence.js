import { writeFile, mkdir } from "node:fs/promises";

const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.PORT || 8105}`;

const prompts = [
  ["Total spent", { prompt: "How much have I spent?" }],
  ["Food spending", { prompt: "How much did I spend on food?" }],
  ["Highest category", { prompt: "Which category is highest?" }],
  ["Remaining budget", { prompt: "How much budget remains?" }],
  ["Proposed INR 8,000", { prompt: "Can I spend another INR 8,000?" }],
  ["Reduction advice", { prompt: "How can I reduce expenses?" }],
  ["Unknown category", { prompt: "How much did I spend on rent?" }],
  ["Empty prompt", { prompt: "   " }],
];

const lines = ["# Live run - AI Smart Expense Assistant", "", `Base URL: ${baseUrl}`, `Run at: ${new Date().toISOString()}`, "", "The server terminal prints one `[tool] ...` line per tool call. Paste those lines into the block below for the tool-execution evidence.", "", "```text", "(tool log lines)", "```", "", "Expected reference values: Food 2,200 | Travel 1,800 | Shopping 5,500 | Entertainment 2,200 | Utilities 1,800 | Total 13,500 | Remaining 6,500 | INR 8,000 request exceeds by 1,500.", ""];

for (const [name, body] of prompts) {
  const res = await fetch(`${baseUrl}/expenses/chat`, {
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
