# Assignment 05 - AI Smart Expense Assistant

Agent that answers natural-language questions about one simulated month of
spending, with every number computed in JavaScript and passed to the model
through four custom tools. LangChain `createAgent()`.

`POST /expenses/chat`

## What the model does and what the code does

| Job | Who does it |
| --- | --- |
| Understand the question and pick tools | Gemini |
| Combine several tools for a compound question | Gemini |
| Add up totals, group by category, work out the balance | JavaScript (`expenses.calc.js`) |
| Validate tool arguments | Zod |
| Keep the model from inventing a category total | Tool returns not-found; prompt forbids arithmetic |
| Write the explanation and the advice | Gemini |
| Log each tool execution | JavaScript |

## Setup

```bash
npm install
cp .env.example .env      # add GEMINI_API_KEY
npm start                 # http://localhost:8105
npm test                  # 20 tests, no key needed
```

## Request flow

```
Client
  |
  v
POST /expenses/chat         route: prompt non-empty string, max 2000 chars
  |
  v
expenseService.answer       agent.invoke(prompt)
  |
  v
createAgent                 system prompt: no model arithmetic, tool data only
  |
  +--> get_total_expenses        -> { total }
  +--> get_category_expenses     -> { found, category, amount } | not-found
  +--> get_expense_breakdown     -> { categories[], total, highest }
  +--> get_budget_status         -> { budget, total, remaining, proposed?, shortfall? }
  |
  v
extractFinalText            last assistant message only
  |
  v
200 { response }   or   502 { error }
```

## Architecture

```
src/
  app.js                        express app factory
  server.js                     wires config, four tools, agent, service
  config.js                     env checks
  routes/expense.routes.js      HTTP layer and validation
  tools/expense.tools.js        four LangChain tools with Zod schemas and logging
  services/
    expenses.calc.js            all arithmetic, pure functions
    expense.agent.js            createAgent + final-text extraction
    expense.service.js          agent call and empty-answer guard
  prompts/expense.prompt.js     system rules
  data/expenses.data.js         the assignment's simulated month and budget
test/expense.test.js            20 tests
scripts/collect-evidence.js     live acceptance run
```

## Tool contracts

| Tool | Input | Output |
| --- | --- | --- |
| `get_total_expenses` | `{}` | `{ total, currency }` |
| `get_category_expenses` | `{ category: string }` | `{ found, category, amount, count }` or not-found |
| `get_expense_breakdown` | `{}` | `{ categories: [{category, amount}], total, highest }` |
| `get_budget_status` | `{ proposedAmount?: number }` | `{ budget, total, remaining, overBudget, proposedAmount?, remainingAfterProposed?, canAfford?, shortfall? }` |

`proposedAmount` is the optional extension the brief allows so a "can I spend
another X" question is answered by exact JavaScript arithmetic instead of model
estimation.

## API

### `POST /expenses/chat`

```json
{ "prompt": "Where am I spending the most money and how much budget is left?" }
```

HTTP 200:

```json
{ "response": "Shopping is your highest category at INR 5,500. You have spent INR 13,500 of your INR 20,000 budget, leaving INR 6,500." }
```

| Status | When |
| --- | --- |
| 200 | Answer produced |
| 400 | Prompt missing, blank, not a string or over 2000 characters; malformed JSON |
| 502 | Model failure or empty answer |
| 404 | Unknown route |

## Where the API key lives

`GEMINI_API_KEY` is read once in `src/config.js`, passed to `ChatGoogle`, and
never returned or logged. `.env` is gitignored.

## What happens when the provider fails

The agent throws, the route logs the cause and returns 502 with a generic
message; an empty completion is also a 502. The numbers themselves live in
JavaScript, so a provider outage never produces a wrong total.

## Reference values (from the brief)

| Category | Amount (INR) |
| --- | ---: |
| Food | 2,200 |
| Travel | 1,800 |
| Shopping | 5,500 |
| Entertainment | 2,200 |
| Utilities | 1,800 |
| Total | 13,500 |
| Remaining budget | 6,500 |

## Tests

`npm test` (20 tests):

1. total matches the reference table
2. every category total matches the reference table
3. category lookup tolerates case and spaces
4. an unknown category returns not-found and no number
5. the breakdown groups, sorts descending and names the highest
6. budget status gives budget, total and remaining
7. an INR 8,000 request reports a 1,500 shortfall
8. an affordable request reports the balance after it
9. empty data returns zeros, not an error
10. all four tools agree with the plain functions
11. the budget tool works with no arguments
12. each tool logs a line naming itself
13. a negative proposed amount is rejected by the schema
14. the system prompt forbids model arithmetic
15. valid prompt returns 200 with the final answer only
16. empty prompt returns 400 with no agent call
17. agent failure returns 502 without leaking the cause
18. empty final answer returns 502
19. `extractFinalText` ignores tool output
20. the agent constructs with all four tools without a network call

## Live evidence

```bash
npm start        # keep the terminal for [tool] lines
npm run evidence
```

`evidence/live-run.md` records the seven acceptance prompts plus an empty prompt,
with real responses. Paste the `[tool] ...` lines from the server terminal into
the placeholder block for the tool-execution evidence.

## Notes and limits

- Data is in memory; the optional `add_expense` tool from the brief's bonus is
  not implemented, so nothing mutates and no restart behaviour is claimed.
- Advice is model wording grounded in tool output; the numbers it quotes are
  deterministic.
