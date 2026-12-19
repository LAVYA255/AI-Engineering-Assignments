import test, { before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { createApp } from "../src/app.js";
import { createPlanService, calculatePlanWindow, utcMidnight } from "../src/services/plan.service.js";
import StudyGoal from "../src/models/StudyGoal.js";
import StudyPlan from "../src/models/StudyPlan.js";
import { startTestServer, silentLogger } from "./helpers.js";

let mongo;
let ownerId;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  await mongoose.connection.db.dropDatabase();
  ownerId = new mongoose.Types.ObjectId();
});

function planText(days = 5) {
  return Array.from({ length: days }, (_, i) => `Day ${i + 1}: ${1.5} hours on React`).join("\n");
}

function fakePlanner(handler) {
  const calls = [];
  return {
    calls,
    async generateStudyPlan(goal, days) {
      calls.push({ goal, days });
      return handler(goal, days, calls.length);
    },
  };
}

async function withServer({ planner, models } = {}, run) {
  const app = createApp({
    StudyGoal: models?.StudyGoal ?? StudyGoal,
    StudyPlan: models?.StudyPlan ?? StudyPlan,
    planner: planner ?? fakePlanner(() => planText()),
    ownerId,
    logger: silentLogger,
  });
  const server = await startTestServer(app);
  try {
    await run({ server });
  } finally {
    await server.close();
  }
}

async function createGoal({ days = 4, hoursPerDay = 1.5, subject = "React" } = {}) {
  const deadline = new Date();
  deadline.setUTCDate(deadline.getUTCDate() + days);
  deadline.setUTCHours(0, 0, 0, 0);
  return StudyGoal.create({
    owner: ownerId,
    subject,
    topics: ["Hooks", "Routing", "Redux"],
    deadline,
    hoursPerDay,
    proficiency: "Beginner",
  });
}

test("inclusive day count for a deadline four days away is 5 days and 7.5 hours", () => {
  const now = new Date("2026-12-19T10:00:00Z");
  const deadline = new Date("2026-12-23T00:00:00Z");
  assert.deepEqual(calculatePlanWindow(deadline, 1.5, now), { days: 5, availableHours: 7.5 });
});

test("a deadline today gives a one-day plan", () => {
  const now = new Date("2026-12-19T23:30:00Z");
  const deadline = new Date("2026-12-19T00:00:00Z");
  assert.equal(calculatePlanWindow(deadline, 2, now).days, 1);
});

test("utcMidnight strips the time and keeps the UTC date", () => {
  assert.equal(utcMidnight("2026-12-19T23:30:00Z").toISOString(), "2026-12-19T00:00:00.000Z");
});

test("preview returns the plan, days, hours and goal version without saving", async () => {
  const goal = await createGoal();
  await withServer({}, async ({ server }) => {
    const res = await server.post("/api/plans/preview", { goalId: String(goal._id) });
    assert.equal(res.status, 200);
    assert.equal(res.body.days, 5);
    assert.equal(res.body.availableHours, 7.5);
    assert.equal(res.body.goalId, String(goal._id));
    assert.equal(res.body.goalVersion, goal.updatedAt.toISOString());
    assert.match(res.body.generatedPlan, /Day 1/);
    assert.equal(await StudyPlan.countDocuments({}), 0, "preview must not save a plan");
  });
});

test("regenerating twice still saves nothing", async () => {
  const goal = await createGoal();
  const planner = fakePlanner((g, d, n) => `${planText()}\n(regeneration ${n})`);
  await withServer({ planner }, async ({ server }) => {
    await server.post("/api/plans/preview", { goalId: String(goal._id) });
    const second = await server.post("/api/plans/preview", { goalId: String(goal._id) });
    assert.equal(second.status, 200);
    assert.match(second.body.generatedPlan, /regeneration 2/);
    assert.equal(planner.calls.length, 2);
    assert.equal(await StudyPlan.countDocuments({}), 0);
  });
});

test("confirm saves one plan with source ai and the same goal", async () => {
  const goal = await createGoal();
  const text = planText();
  await withServer({}, async ({ server }) => {
    const res = await server.post("/api/plans/confirm", {
      goalId: String(goal._id),
      goalVersion: goal.updatedAt.toISOString(),
      generatedPlan: text,
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.source, "ai");
    assert.equal(String(res.body.goalId), String(goal._id));
    assert.equal(res.body.generatedPlan, text);
    assert.equal(await StudyPlan.countDocuments({}), 1);
  });
});

test("blank approved text returns 400 and saves nothing", async () => {
  const goal = await createGoal();
  await withServer({}, async ({ server }) => {
    const res = await server.post("/api/plans/confirm", {
      goalId: String(goal._id),
      goalVersion: goal.updatedAt.toISOString(),
      generatedPlan: "   ",
    });
    assert.equal(res.status, 400);
    assert.equal(await StudyPlan.countDocuments({}), 0);
  });
});

test("approved text over 50,000 characters returns 400", async () => {
  const goal = await createGoal();
  await withServer({}, async ({ server }) => {
    const res = await server.post("/api/plans/confirm", {
      goalId: String(goal._id),
      goalVersion: goal.updatedAt.toISOString(),
      generatedPlan: "a".repeat(50001),
    });
    assert.equal(res.status, 400);
    assert.equal(await StudyPlan.countDocuments({}), 0);
  });
});

test("a stale goal version returns 409 and saves nothing", async () => {
  const goal = await createGoal();
  const staleVersion = goal.updatedAt.toISOString();
  await new Promise((resolve) => setTimeout(resolve, 5));
  goal.hoursPerDay = 2;
  await goal.save();

  await withServer({}, async ({ server }) => {
    const res = await server.post("/api/plans/confirm", {
      goalId: String(goal._id),
      goalVersion: staleVersion,
      generatedPlan: planText(),
    });
    assert.equal(res.status, 409);
    assert.match(res.body.error, /changed since this preview/);
    assert.equal(await StudyPlan.countDocuments({}), 0);
  });
});

test("a preview taken before an edit cannot be confirmed afterwards", async () => {
  const goal = await createGoal();
  await withServer({}, async ({ server }) => {
    const preview = await server.post("/api/plans/preview", { goalId: String(goal._id) });
    assert.equal(preview.status, 200);

    await new Promise((resolve) => setTimeout(resolve, 5));
    goal.hoursPerDay = 2;
    await goal.save();

    const confirm = await server.post("/api/plans/confirm", {
      goalId: String(goal._id),
      goalVersion: preview.body.goalVersion,
      generatedPlan: preview.body.generatedPlan,
    });
    assert.equal(confirm.status, 409);
  });
});

test("an invalid goal id returns 400 on preview", async () => {
  await withServer({}, async ({ server }) => {
    const res = await server.post("/api/plans/preview", { goalId: "not-an-id" });
    assert.equal(res.status, 400);
  });
});

test("an unknown goal id returns 404", async () => {
  await withServer({}, async ({ server }) => {
    const res = await server.post("/api/plans/preview", { goalId: String(new mongoose.Types.ObjectId()) });
    assert.equal(res.status, 404);
  });
});

test("a past deadline returns 400 and never calls the model", async () => {
  const deadline = new Date();
  deadline.setUTCDate(deadline.getUTCDate() - 2);
  const goal = await StudyGoal.create({
    owner: ownerId,
    subject: "React",
    topics: ["Hooks"],
    deadline,
    hoursPerDay: 1,
    proficiency: "Beginner",
  });
  const planner = fakePlanner(() => planText());
  await withServer({ planner }, async ({ server }) => {
    const res = await server.post("/api/plans/preview", { goalId: String(goal._id) });
    assert.equal(res.status, 400);
    assert.match(res.body.error, /already passed/);
    assert.equal(planner.calls.length, 0);
  });
});

test("a deadline over 30 days returns 400 and never calls the model", async () => {
  const goal = await createGoal({ days: 40 });
  const planner = fakePlanner(() => planText());
  await withServer({ planner }, async ({ server }) => {
    const res = await server.post("/api/plans/preview", { goalId: String(goal._id) });
    assert.equal(res.status, 400);
    assert.match(res.body.error, /up to 30 days/);
    assert.equal(planner.calls.length, 0);
  });
});

test("an empty model answer returns 502 and saves nothing", async () => {
  const goal = await createGoal();
  await withServer({ planner: fakePlanner(() => "   ") }, async ({ server }) => {
    const res = await server.post("/api/plans/preview", { goalId: String(goal._id) });
    assert.equal(res.status, 502);
    assert.equal(await StudyPlan.countDocuments({}), 0);
  });
});

test("a model failure returns 502 and saves nothing", async () => {
  const goal = await createGoal();
  const planner = fakePlanner(() => {
    throw new Error("Gemini 429: quota exceeded for key AIza-secret");
  });
  await withServer({ planner }, async ({ server }) => {
    const res = await server.post("/api/plans/preview", { goalId: String(goal._id) });
    assert.equal(res.status, 502);
    assert.ok(!JSON.stringify(res.body).includes("AIza-secret"));
    assert.equal(await StudyPlan.countDocuments({}), 0);
  });
});

test("a database failure on save returns 500", async () => {
  const goal = await createGoal();
  const brokenStudyPlan = {
    async create() {
      throw new Error("mongo write concern failed");
    },
    find() {
      return { sort: () => ({ limit: async () => [] }) };
    },
  };
  await withServer({ models: { StudyPlan: brokenStudyPlan } }, async ({ server }) => {
    const res = await server.post("/api/plans/confirm", {
      goalId: String(goal._id),
      goalVersion: goal.updatedAt.toISOString(),
      generatedPlan: planText(),
    });
    assert.equal(res.status, 500);
  });
});

test("the goal list returns the seeded goal with its version", async () => {
  const goal = await createGoal();
  await withServer({}, async ({ server }) => {
    const res = await fetch(`${server.baseUrl}/api/goals`);
    const goals = await res.json();
    assert.equal(res.status, 200);
    assert.equal(goals.length, 1);
    assert.equal(goals[0].subject, goal.subject);
    assert.ok(goals[0].updatedAt);
  });
});

test("creating a goal validates the payload", async () => {
  await withServer({}, async ({ server }) => {
    const bad = await server.post("/api/goals", { subject: "", topics: [], hoursPerDay: 99 });
    assert.equal(bad.status, 400);

    const good = await server.post("/api/goals", {
      subject: "Node.js",
      topics: ["Streams"],
      deadline: new Date(Date.now() + 5 * 86400000).toISOString(),
      hoursPerDay: 2,
      proficiency: "Intermediate",
    });
    assert.equal(good.status, 201);
    assert.equal(good.body.subject, "Node.js");
  });
});

test("plan listing is scoped to the goal and newest first", async () => {
  const first = await createGoal({ subject: "React" });
  const second = await createGoal({ subject: "Node" });
  await withServer({}, async ({ server }) => {
    await server.post("/api/plans/confirm", {
      goalId: String(first._id),
      goalVersion: first.updatedAt.toISOString(),
      generatedPlan: "Day 1: React",
    });
    await new Promise((resolve) => setTimeout(resolve, 5));
    await server.post("/api/plans/confirm", {
      goalId: String(first._id),
      goalVersion: first.updatedAt.toISOString(),
      generatedPlan: "Day 1: React again",
    });
    await server.post("/api/plans/confirm", {
      goalId: String(second._id),
      goalVersion: second.updatedAt.toISOString(),
      generatedPlan: "Day 1: Node",
    });

    const res = await fetch(`${server.baseUrl}/api/plans?goalId=${first._id}`);
    const plans = await res.json();
    assert.equal(plans.length, 2);
    assert.equal(plans[0].generatedPlan, "Day 1: React again");
    assert.ok(plans.every((plan) => String(plan.goalId) === String(first._id)));
  });
});

test("the service can be built directly with an injected planner", async () => {
  const goal = await createGoal();
  const service = createPlanService({
    planner: fakePlanner(() => planText()),
    StudyGoal,
    StudyPlan,
    ownerId,
  });
  const preview = await service.preview({ goalId: String(goal._id) });
  assert.equal(preview.days, 5);
});
