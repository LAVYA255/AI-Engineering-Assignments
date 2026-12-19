import { writeFile, mkdir } from "node:fs/promises";

const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.PORT || 8106}`;

const prompts = [
  ["Price of MacBook Air", { prompt: "What is the price of the MacBook Air?" }],
  ["Laptops under 60000", { prompt: "Show me laptops at or under INR 60,000." }],
  ["Dell availability", { prompt: "Is the Dell Inspiron available?" }],
  ["16GB laptop within 60000", { prompt: "I am a software engineering student looking for a laptop within 60000 with at least 16GB RAM. What should I buy from your store?" }],
  ["External comparison", { prompt: "Compare the ASUS Vivobook with online prices." }],
  ["Laptop plus accessories", { prompt: "Laptop and accessories within INR 60,000?" }],
  ["General question", { prompt: "What is an operating system?" }],
  ["Empty prompt", { prompt: "  " }],
];

const lines = ["# Live run - AI Shopping Advisor", "", `Base URL: ${baseUrl}`, `Run at: ${new Date().toISOString()}`, "", "The server terminal prints one `[tool] ...` line per store tool call. Paste them into the block below.", "", "```text", "(tool log lines)", "```", ""];

for (const [name, body] of prompts) {
  const res = await fetch(`${baseUrl}/shopping/chat`, {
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
