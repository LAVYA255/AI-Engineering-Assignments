import { writeFile, mkdir } from "node:fs/promises";

const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.PORT || 8103}`;

const cases = [
  ["Frontend role, React skills", { targetRole: "Frontend Developer", currentSkills: ["JavaScript", "React", "CSS"], experienceLevel: "fresher", location: "India" }],
  ["Backend role, Node skills", { targetRole: "Backend Developer", currentSkills: ["JavaScript", "Node.js", "Express", "MongoDB"], experienceLevel: "fresher", location: "India" }],
  ["AI Engineer, no AI skills", { targetRole: "AI Engineer", currentSkills: [], experienceLevel: "fresher", location: "Bengaluru" }],
  ["Different location", { targetRole: "Backend Developer", currentSkills: ["Python"], experienceLevel: "1-2 years", location: "Berlin, Germany" }],
  ["Missing target role", { currentSkills: ["JavaScript"], experienceLevel: "fresher", location: "India" }],
];

const lines = ["# Live run - AI Career Research Assistant", "", `Base URL: ${baseUrl}`, `Run at: ${new Date().toISOString()}`, "", "A search failure case can be produced by running with an invalid TAVILY_API_KEY; the response must disclose it rather than invent evidence.", ""];

for (const [name, body] of cases) {
  const res = await fetch(`${baseUrl}/career/analyze`, {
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
