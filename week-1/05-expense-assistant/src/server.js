import { loadConfig } from "./config.js";
import { createApp } from "./app.js";
import { createExpenseTools } from "./tools/expense.tools.js";
import { createExpenseAgent } from "./services/expense.agent.js";
import { createExpenseService } from "./services/expense.service.js";

const config = loadConfig();
const tools = createExpenseTools({ logger: console });
const agent = createExpenseAgent({
  apiKey: config.apiKey,
  model: config.model,
  tools: [tools.totalExpenses, tools.categoryExpenses, tools.expenseBreakdown, tools.budgetStatus],
});
const expenseService = createExpenseService({ agent });
const app = createApp({ expenseService });

app.listen(config.port, () => {
  console.log(`Expense assistant on http://localhost:${config.port}`);
  console.log(`Model: ${config.model} (4 custom tools)`);
});
