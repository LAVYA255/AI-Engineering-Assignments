import { tool } from "@langchain/core/tools";
import { z } from "zod";
import {
  getTotalExpenses,
  getCategoryExpenses,
  getExpenseBreakdown,
  getBudgetStatus,
} from "../services/expenses.calc.js";
import { expenses, monthlyBudget } from "../data/expenses.data.js";

/**
 * Four independent tools over the same in-memory data. Each returns JSON so the
 * model can quote exact figures, and each logs a line so a run can be audited.
 */
export function createExpenseTools({ logger = console, data = expenses, budget = monthlyBudget } = {}) {
  const totalExpenses = tool(
    async () => {
      logger.log("[tool] get_total_expenses");
      return JSON.stringify({ total: getTotalExpenses(data), currency: "INR" });
    },
    {
      name: "get_total_expenses",
      description:
        "Return the total amount spent this month in INR, across all categories. Use for any question about overall spending.",
      schema: z.object({}),
    },
  );

  const categoryExpenses = tool(
    async ({ category }) => {
      logger.log(`[tool] get_category_expenses category="${category}"`);
      return JSON.stringify({ ...getCategoryExpenses(data, category), currency: "INR" });
    },
    {
      name: "get_category_expenses",
      description:
        "Return how much was spent in one category (food, travel, shopping, entertainment, utilities). Returns a not-found result for a category with no recorded spending.",
      schema: z.object({
        category: z.string().describe("The spending category, for example food, travel, shopping, entertainment or utilities."),
      }),
    },
  );

  const expenseBreakdown = tool(
    async () => {
      logger.log("[tool] get_expense_breakdown");
      return JSON.stringify({ ...getExpenseBreakdown(data), currency: "INR" });
    },
    {
      name: "get_expense_breakdown",
      description:
        "Return spending grouped by category with totals, sorted from highest to lowest, plus the highest category. Use before any claim about where the most money goes.",
      schema: z.object({}),
    },
  );

  const budgetStatus = tool(
    async ({ proposedAmount }) => {
      logger.log(`[tool] get_budget_status proposedAmount=${proposedAmount ?? "none"}`);
      return JSON.stringify({
        ...getBudgetStatus(data, budget, proposedAmount),
        currency: "INR",
      });
    },
    {
      name: "get_budget_status",
      description:
        "Return the monthly budget, total spent and remaining balance. Optionally pass a proposed purchase amount to get whether it fits, the remaining balance after it and any shortfall.",
      schema: z.object({
        proposedAmount: z
          .number()
          .nonnegative()
          .optional()
          .describe("Optional proposed purchase amount in INR to test against the remaining budget."),
      }),
    },
  );

  return { totalExpenses, categoryExpenses, expenseBreakdown, budgetStatus };
}
