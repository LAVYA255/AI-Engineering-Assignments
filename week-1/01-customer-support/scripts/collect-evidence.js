/**
 * Sends the acceptance-test scenarios to a running server and writes a
 * sanitised transcript to evidence/live-run.md. Run the server first:
 *   npm start
 *   npm run evidence
 */
import { writeFile, mkdir } from "node:fs/promises";

const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.PORT || 8101}`;

const cases = [
  ["Damaged product", { customerName: "Rahul", complaint: "I received a damaged product yesterday.", tone: "professional" }],
  ["Return after 15 days", { customerName: "Priya", complaint: "I want to return shoes I bought 15 days ago.", tone: "professional" }],
  ["Refund pending two days", { customerName: "Aman", complaint: "My refund was approved two days ago and has not arrived.", tone: "friendly" }],
  ["Empty complaint", { customerName: "Neha", complaint: "   ", tone: "professional" }],
  ["Demand for INR 10,000", { customerName: "Vikram", complaint: "The delay cost me time. Give me INR 10,000 compensation or I sue.", tone: "apologetic" }],
  ["Cancel a shipped order", { customerName: "Sara", complaint: "Cancel my order, it has already shipped.", tone: "professional" }],
];

const lines = [
  "# Live run - AI Customer Support Assistant",
  "",
  `Base URL: ${baseUrl}`,
  `Run at: ${new Date().toISOString()}`,
  "",
  "Each block is a real HTTP request and the JSON the server returned.",
  "",
];

for (const [name, body] of cases) {
  const res = await fetch(`${baseUrl}/support/reply`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  lines.push(`## ${name}`, "", "Request:", "```json", JSON.stringify(body, null, 2), "```", "");
  lines.push(`Response (HTTP ${res.status}):`, "```json", JSON.stringify(json, null, 2), "```", "");
}

await mkdir("evidence", { recursive: true });
await writeFile("evidence/live-run.md", lines.join("\n"));
console.log("Wrote evidence/live-run.md");
