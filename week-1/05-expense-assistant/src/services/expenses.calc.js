/**
 * All arithmetic happens here, in JavaScript. The model reads these numbers
 * and explains them; it never computes a total itself.
 */

const round2 = (value) => Math.round(value * 100) / 100;

export function getTotalExpenses(expenses) {
  return round2(expenses.reduce((sum, item) => sum + item.amount, 0));
}

export function getCategoryExpenses(expenses, category) {
  const normalized = String(category ?? "").toLowerCase().trim();
  const matches = expenses.filter((item) => item.category.toLowerCase() === normalized);

  if (!normalized) {
    return { found: false, category: "", message: "No category was provided." };
  }
  if (matches.length === 0) {
    return {
      found: false,
      category: normalized,
      message: `No recorded spending for category "${normalized}". Do not invent an amount.`,
    };
  }

  const amount = round2(matches.reduce((sum, item) => sum + item.amount, 0));
  return { found: true, category: normalized, amount, count: matches.length };
}

export function getExpenseBreakdown(expenses) {
  const totals = new Map();
  for (const item of expenses) {
    const key = item.category.toLowerCase();
    totals.set(key, (totals.get(key) ?? 0) + item.amount);
  }
  const categories = [...totals.entries()]
    .map(([category, amount]) => ({ category, amount: round2(amount) }))
    .sort((a, b) => b.amount - a.amount || a.category.localeCompare(b.category));

  return {
    categories,
    total: getTotalExpenses(expenses),
    highest: categories[0] ?? null,
  };
}

export function getBudgetStatus(expenses, budget, proposedAmount) {
  const total = getTotalExpenses(expenses);
  const remaining = round2(budget - total);
  const status = {
    budget: round2(budget),
    total,
    remaining,
    overBudget: remaining < 0,
  };

  if (proposedAmount !== undefined && proposedAmount !== null) {
    const afterPurchase = round2(remaining - proposedAmount);
    status.proposedAmount = round2(proposedAmount);
    status.remainingAfterProposed = afterPurchase;
    status.canAfford = afterPurchase >= 0;
    status.shortfall = afterPurchase < 0 ? round2(Math.abs(afterPurchase)) : 0;
  }

  return status;
}
