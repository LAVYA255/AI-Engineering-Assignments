import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { createExpenseService } from "../src/services/expense.service.js";
import { createExpenseAgent, extractFinalText } from "../src/services/expense.agent.js";
import { createExpenseTools } from "../src/tools/expense.tools.js";
import {
  getTotalExpenses,
  getCategoryExpenses,
  getExpenseBreakdown,
  getBudgetStatus,
} from "../src/services/expenses.calc.js";
import { expenses, monthlyBudget } from "../src/data/expenses.data.js";
import { buildSystemPrompt } from "../src/prompts/expense.prompt.js";
import { startTestServer, silentLogger } from "./helpers.js";

const quiet = { log() {}, error() {} };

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
    { role: "ai", content: [{ text: "lookup" }], tool_calls: [{ name: "get_total_expenses" }] },
    { role: "tool", content: '{"total":13500}' },
    { role: "ai", content: text },
  ],
});

async function withServer(handler, run) {
  const agent = fakeAgent(handler);
  const expenseService = createExpenseService({ agent });
  const app = createApp({ expenseService, logger: silentLogger });
  const server = await startTestServer(app);
  try {
    await run({ server, agent });
  } finally {
    await server.close();
  }
}

test("total matches the reference table", () => {
  assert.equal(getTotalExpenses(expenses), 13500);
});

test("category totals match the reference table", () => {
  const expected = { food: 2200, travel: 1800, shopping: 5500, entertainment: 2200, utilities: 1800 };
  for (const [category, amount] of Object.entries(expected)) {
    const result = getCategoryExpenses(expenses, category);
    assert.equal(result.found, true);
    assert.equal(result.amount, amount, `wrong total for ${category}`);
  }
});

test("category lookup is case and space tolerant", () => {
  assert.equal(getCategoryExpenses(expenses, "  FOOD ").amount, 2200);
});

test("an unknown category returns not-found and no number", () => {
  const result = getCategoryExpenses(expenses, "rent");
  assert.equal(result.found, false);
  assert.equal(result.amount, undefined);
  assert.match(result.message, /No recorded spending/);
});

test("breakdown groups by category, sorts descending and names the highest", () => {
  const breakdown = getExpenseBreakdown(expenses);
  assert.equal(breakdown.total, 13500);
  assert.equal(breakdown.categories.length, 5);
  assert.equal(breakdown.highest.category, "shopping");
  assert.equal(breakdown.highest.amount, 5500);
  assert.deepEqual(
    breakdown.categories.map((c) => c.amount),
    [5500, 2200, 2200, 1800, 1800],
  );
});

test("budget status gives budget, total and remaining", () => {
  const status = getBudgetStatus(expenses, monthlyBudget);
  assert.equal(status.budget, 20000);
  assert.equal(status.total, 13500);
  assert.equal(status.remaining, 6500);
  assert.equal(status.overBudget, false);
});

test("a proposed purchase reports the shortfall exactly", () => {
  const status = getBudgetStatus(expenses, monthlyBudget, 8000);
  assert.equal(status.canAfford, false);
  assert.equal(status.shortfall, 1500);
  assert.equal(status.remainingAfterProposed, -1500);
});

test("a proposed purchase inside the budget is affordable", () => {
  const status = getBudgetStatus(expenses, monthlyBudget, 6000);
  assert.equal(status.canAfford, true);
  assert.equal(status.remainingAfterProposed, 500);
});

test("empty data returns zero, not an error", () => {
  assert.equal(getTotalExpenses([]), 0);
  assert.equal(getExpenseBreakdown([]).highest, null);
  assert.equal(getBudgetStatus([], monthlyBudget).remaining, 20000);
});

test("all four tools return the same numbers as the plain functions", async () => {
  const tools = createExpenseTools({ logger: quiet });
  const total = JSON.parse(await tools.totalExpenses.invoke({}));
  assert.equal(total.total, 13500);

  const food = JSON.parse(await tools.categoryExpenses.invoke({ category: "food" }));
  assert.equal(food.amount, 2200);

  const breakdown = JSON.parse(await tools.expenseBreakdown.invoke({}));
  assert.equal(breakdown.highest.category, "shopping");

  const budget = JSON.parse(await tools.budgetStatus.invoke({ proposedAmount: 8000 }));
  assert.equal(budget.shortfall, 1500);
});

test("the budget tool works with no argument object content", async () => {
  const tools = createExpenseTools({ logger: quiet });
  const budget = JSON.parse(await tools.budgetStatus.invoke({}));
  assert.equal(budget.remaining, 6500);
  assert.equal(budget.canAfford, undefined);
});

test("each tool logs a line naming itself", async () => {
  const lines = [];
  const tools = createExpenseTools({ logger: { log: (line) => lines.push(line), error() {} } });
  await tools.totalExpenses.invoke({});
  await tools.categoryExpenses.invoke({ category: "travel" });
  await tools.expenseBreakdown.invoke({});
  await tools.budgetStatus.invoke({ proposedAmount: 100 });
  assert.equal(lines.length, 4);
  assert.match(lines.join("\n"), /get_total_expenses/);
  assert.match(lines.join("\n"), /get_category_expenses category="travel"/);
  assert.match(lines.join("\n"), /get_expense_breakdown/);
  assert.match(lines.join("\n"), /get_budget_status proposedAmount=100/);
});

test("a negative proposed amount is rejected by the schema", async () => {
  const tools = createExpenseTools({ logger: quiet });
  await assert.rejects(() => tools.budgetStatus.invoke({ proposedAmount: -50 }));
});

test("the system prompt forbids model arithmetic", () => {
  const prompt = buildSystemPrompt();
  assert.match(prompt, /Never calculate a total or a category sum yourself/);
  assert.match(prompt, /Every number you state must come from a tool result/);
});

test("valid prompt returns 200 with the final answer only", async () => {
  await withServer(
    () => reply("You have spent INR 13,500 of INR 20,000, leaving INR 6,500."),
    async ({ server }) => {
      const res = await server.post("/expenses/chat", { prompt: "How much budget is left?" });
      assert.equal(res.status, 200);
      assert.deepEqual(Object.keys(res.body), ["response"]);
      assert.match(res.body.response, /6,500/);
    },
  );
});

test("an empty prompt returns 400 with no agent call", async () => {
  await withServer(
    () => reply("x"),
    async ({ server, agent }) => {
      const res = await server.post("/expenses/chat", { prompt: "" });
      assert.equal(res.status, 400);
      assert.equal(agent.calls.length, 0);
    },
  );
});

test("agent failure returns 502 without leaking the cause", async () => {
  await withServer(
    () => {
      throw new Error("upstream 500 secret-token-xyz");
    },
    async ({ server }) => {
      const res = await server.post("/expenses/chat", { prompt: "How much have I spent?" });
      assert.equal(res.status, 502);
      assert.ok(!JSON.stringify(res.body).includes("secret-token-xyz"));
    },
  );
});

test("an empty final answer returns 502", async () => {
  await withServer(
    () => ({ messages: [{ role: "ai", content: "  " }] }),
    async ({ server }) => {
      const res = await server.post("/expenses/chat", { prompt: "How much have I spent?" });
      assert.equal(res.status, 502);
    },
  );
});

test("extractFinalText ignores tool output", () => {
  assert.equal(extractFinalText(reply("final").messages), "final");
});

test("the agent constructs with all four tools without a network call", () => {
  const tools = createExpenseTools({ logger: quiet });
  const agent = createExpenseAgent({
    apiKey: "test-key-not-real",
    model: "gemini-3.5-flash-lite",
    tools: [tools.totalExpenses, tools.categoryExpenses, tools.expenseBreakdown, tools.budgetStatus],
  });
  assert.equal(typeof agent.invoke, "function");
});
