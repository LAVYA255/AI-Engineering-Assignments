/**
 * Live acceptance run against a running API with a real MongoDB and Gemini key.
 *   npm start
 *   npm run evidence
 */
import { writeFile, mkdir } from "node:fs/promises";

const baseUrl = process.env.API_URL || `http://localhost:${process.env.PORT || 8201}`;

async function call(method, path, body) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  let json;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  return { status: res.status, json };
}

const lines = ["# Live run - Personalized AI Study Plan Generator", "", `Base URL: ${baseUrl}`, `Run at: ${new Date().toISOString()}`, ""];

let goals = (await call("GET", "/api/goals")).json ?? [];
if (goals.length === 0) {
  const deadline = new Date();
  deadline.setUTCDate(deadline.getUTCDate() + 4);
  const created = await call("POST", "/api/goals", {
    subject: "React",
    topics: ["Hooks", "Routing", "Redux"],
    deadline: deadline.toISOString(),
    hoursPerDay: 1.5,
    proficiency: "Beginner",
  });
  lines.push("## Seeded goal", "", "```json", JSON.stringify(created.json, null, 2), "```", "");
  goals = [created.json];
}

const goal = goals[0];
lines.push("## Goal under test", "", "```json", JSON.stringify(goal, null, 2), "```", "");

const before = await call("GET", `/api/plans?goalId=${goal._id}`);
lines.push(`## Plan count before preview`, "", `HTTP ${before.status}, documents: ${(before.json ?? []).length}`, "");

const preview = await call("POST", "/api/plans/preview", { goalId: goal._id });
lines.push("## Preview", "", `HTTP ${preview.status}`, "```json", JSON.stringify(preview.json, null, 2), "```", "");

const afterPreview = await call("GET", `/api/plans?goalId=${goal._id}`);
lines.push(`## Plan count after preview (must equal the count before)`, "", `HTTP ${afterPreview.status}, documents: ${(afterPreview.json ?? []).length}`, "");

if (preview.status === 200) {
  const confirm = await call("POST", "/api/plans/confirm", {
    goalId: goal._id,
    goalVersion: preview.json.goalVersion,
    generatedPlan: preview.json.generatedPlan,
  });
  lines.push("## Confirm", "", `HTTP ${confirm.status}`, "```json", JSON.stringify(confirm.json, null, 2), "```", "");

  const stale = await call("POST", "/api/plans/confirm", {
    goalId: goal._id,
    goalVersion: "2020-01-01T00:00:00.000Z",
    generatedPlan: "Day 1: stale",
  });
  lines.push("## Stale preview rejection", "", `HTTP ${stale.status}`, "```json", JSON.stringify(stale.json, null, 2), "```", "");

  const afterConfirm = await call("GET", `/api/plans?goalId=${goal._id}`);
  lines.push(`## Plan count after confirm`, "", `HTTP ${afterConfirm.status}, documents: ${(afterConfirm.json ?? []).length}`, "");
}

const badId = await call("POST", "/api/plans/preview", { goalId: "not-an-id" });
lines.push("## Invalid id", "", `HTTP ${badId.status}`, "```json", JSON.stringify(badId.json, null, 2), "```", "");

await mkdir("evidence", { recursive: true });
await writeFile("evidence/live-run.md", lines.join("\n"));
console.log("Wrote evidence/live-run.md");
