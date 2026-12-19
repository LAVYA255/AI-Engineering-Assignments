# AI Engineering - Week 1 assignments

Six independent Express + Gemini applications from the Week 1 brief (classes 1
and 2: Gemini SDK, LangChain, Tavily, custom tools, agents).

| # | Assignment | Concept | Endpoint | Tests |
| --- | --- | --- | --- | ---: |
| 01 | [AI Customer Support Assistant](01-customer-support/) | Native Gemini SDK | `POST /support/reply` | 10 |
| 02 | [AI Interview Feedback System](02-interview-evaluator/) | LangChain `invoke()` | `POST /interview/evaluate` | 12 |
| 03 | [AI Career Research Assistant](03-career-research/) | `createAgent()` + Tavily | `POST /career/analyze` | 16 |
| 04 | [AI University Helpdesk Agent](04-university-helpdesk/) | Custom Zod tool | `POST /helpdesk/chat` | 17 |
| 05 | [AI Smart Expense Assistant](05-expense-assistant/) | Four custom tools | `POST /expenses/chat` | 20 |
| 06 | [AI Shopping Advisor](06-shopping-advisor/) | Internal + external tools | `POST /shopping/chat` | 20 |

Each folder is self-contained: its own `package.json`, `.env.example`,
`.gitignore`, `README.md`, `src/`, `test/` and `scripts/collect-evidence.js`.

## Running one assignment

```bash
cd 01-customer-support
npm install
cp .env.example .env     # add keys
npm start
npm test
```

Ports run from 8101 to 8106, one per assignment, so several can run at once.

## Keys

| Key | Used by |
| --- | --- |
| `GEMINI_API_KEY` | all six |
| `TAVILY_API_KEY` | 03, 06 |

Keys live only in each folder's `.env`, which is gitignored. `.env.example`
holds placeholders.

## Test approach

`npm test` in each folder runs Node's built-in test runner against the real
Express app on an ephemeral port, with the model (or agent) replaced by a fake.
That means validation, status codes, prompt construction, deterministic business
logic, tool schemas, tool logging and error handling are all covered without an
API key or a network call.

`npm run evidence` against a running server produces `evidence/live-run.md` with
the brief's acceptance scenarios and the exact responses, which is the tested-
request evidence the rubric asks for. Agent assignments (03, 04, 05, 06) print
`[tool] ...` lines to the server terminal; paste those into the evidence file for
the tool-execution requirement.

## Rubric mapping

| Criterion | Marks | Where |
| --- | ---: | --- |
| Core functionality | 30 | endpoint works end to end, correct response shape |
| LLM or agent implementation | 25 | SDK / LangChain / agent / tools, final-text extraction |
| Response accuracy and relevance | 20 | grounded data, no invented facts, acceptance scenarios |
| Validation and error handling | 15 | 400 before the model call, 502 on provider failure |
| Code quality and documentation | 10 | service layer, prompts separate, README with diagram |
