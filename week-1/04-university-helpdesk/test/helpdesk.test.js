import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { createHelpdeskService } from "../src/services/helpdesk.service.js";
import { createHelpdeskAgent, extractFinalText } from "../src/services/helpdesk.agent.js";
import { createUniversityTool } from "../src/tools/university.tool.js";
import { getUniversityInformation, normalizeTopic } from "../src/services/university.lookup.js";
import { buildSystemPrompt } from "../src/prompts/helpdesk.prompt.js";
import { universityInformation } from "../src/data/university.data.js";
import { startTestServer, silentLogger } from "./helpers.js";

function fakeAgent(handler) {
  const calls = [];
  return {
    calls,
    async invoke(prompt) {
      calls.push(prompt);
      return handler(prompt, calls.length);
    },
  };
}

const reply = (text) => ({
  messages: [
    { role: "user", content: "question" },
    { role: "ai", content: [{ text: "lookup" }], tool_calls: [{ name: "get_university_information" }] },
    { role: "tool", content: '{"found":true,"topic":"fees","information":"The semester fee payment deadline is December 5."}' },
    { role: "ai", content: text },
  ],
});

async function withServer(handler, run) {
  const agent = fakeAgent(handler);
  const helpdeskService = createHelpdeskService({ agent });
  const app = createApp({ helpdeskService, logger: silentLogger });
  const server = await startTestServer(app);
  try {
    await run({ server, agent });
  } finally {
    await server.close();
  }
}

const quietLogger = { log() {}, error() {} };

test("lookup returns the exact policy for an exact topic", () => {
  const result = getUniversityInformation("fees");
  assert.equal(result.found, true);
  assert.match(result.information, /December 5/);
});

test("lookup survives case, spacing and paraphrase", () => {
  assert.equal(getUniversityInformation("  LIBRARY  ").topic, "library");
  assert.equal(getUniversityInformation("what are the exam dates").topic, "examination");
  assert.equal(getUniversityInformation("semester fee payment").topic, "fees");
  assert.equal(normalizeTopic("  Late   Submissions "), "late submissions");
});

test("lookup returns a not-found result for unknown topics", () => {
  const result = getUniversityInformation("hostel wifi password");
  assert.equal(result.found, false);
  assert.match(result.message, /No information is available/);
});

test("lookup returns not-found for an empty topic", () => {
  assert.equal(getUniversityInformation("   ").found, false);
});

test("every seeded topic is retrievable", () => {
  for (const entry of universityInformation) {
    assert.equal(getUniversityInformation(entry.topic).information, entry.information);
  }
});

test("the custom tool returns the lookup result as JSON", async () => {
  const tool = createUniversityTool({ logger: quietLogger });
  const result = await tool.invoke({ topic: "attendance" });
  const parsed = JSON.parse(result);
  assert.equal(parsed.found, true);
  assert.match(parsed.information, /75%/);
});

test("the custom tool reports not-found instead of inventing a policy", async () => {
  const tool = createUniversityTool({ logger: quietLogger });
  const parsed = JSON.parse(await tool.invoke({ topic: "hostel wifi" }));
  assert.equal(parsed.found, false);
});

test("the custom tool logs each real execution", async () => {
  const lines = [];
  const tool = createUniversityTool({ logger: { log: (line) => lines.push(line), error() {} } });
  await tool.invoke({ topic: "library" });
  assert.equal(lines.length, 1);
  assert.match(lines[0], /get_university_information topic="library"/);
});

test("the tool rejects a non-string topic", async () => {
  const tool = createUniversityTool({ logger: quietLogger });
  await assert.rejects(() => tool.invoke({ topic: 42 }));
});

test("valid prompt returns 200 with the final answer only", async () => {
  await withServer(
    () => reply("The semester fee payment deadline is December 5."),
    async ({ server }) => {
      const res = await server.post("/helpdesk/chat", { prompt: "When must I pay fees?" });
      assert.equal(res.status, 200);
      assert.deepEqual(Object.keys(res.body), ["response"]);
      assert.match(res.body.response, /December 5/);
    },
  );
});

test("an empty prompt returns 400 and never calls the agent", async () => {
  await withServer(
    () => reply("x"),
    async ({ server, agent }) => {
      const res = await server.post("/helpdesk/chat", { prompt: "   " });
      assert.equal(res.status, 400);
      assert.equal(agent.calls.length, 0);
    },
  );
});

test("an over-long prompt returns 400", async () => {
  await withServer(
    () => reply("x"),
    async ({ server, agent }) => {
      const res = await server.post("/helpdesk/chat", { prompt: "a".repeat(2001) });
      assert.equal(res.status, 400);
      assert.equal(agent.calls.length, 0);
    },
  );
});

test("agent failure returns 502 without leaking the cause", async () => {
  await withServer(
    () => {
      throw new Error("model overloaded: internal trace abc123");
    },
    async ({ server }) => {
      const res = await server.post("/helpdesk/chat", { prompt: "When are exams?" });
      assert.equal(res.status, 502);
      assert.ok(!JSON.stringify(res.body).includes("abc123"));
    },
  );
});

test("an empty final answer returns 502", async () => {
  await withServer(
    () => ({ messages: [{ role: "ai", content: "" }] }),
    async ({ server }) => {
      const res = await server.post("/helpdesk/chat", { prompt: "When are exams?" });
      assert.equal(res.status, 502);
    },
  );
});

test("the system prompt names the tool but does not contain the policies", () => {
  const prompt = buildSystemPrompt();
  assert.match(prompt, /get_university_information/);
  assert.ok(!prompt.includes("75%"), "policy values must come from the tool, not the prompt");
  assert.ok(!prompt.includes("December 15"));
  assert.ok(!prompt.includes("8 AM"));
});

test("extractFinalText ignores the tool message", () => {
  assert.equal(extractFinalText(reply("final answer").messages), "final answer");
});

test("the agent constructs with the custom tool without a network call", () => {
  const tool = createUniversityTool({ logger: quietLogger });
  const agent = createHelpdeskAgent({
    apiKey: "test-key-not-real",
    model: "gemini-3.5-flash-lite",
    universityTool: tool,
  });
  assert.equal(typeof agent.invoke, "function");
});
