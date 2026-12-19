# AI Engineering - L&D assignments (weeks 1 and 2)

Coursework for the Scaler L&D AI Engineering course (instructor repo:
`mrinal1224/L-D-AI-Engineering-2028-A`), built as one submission repository with
a folder per assignment.

| Week | Assignment | Stack | Endpoint(s) | Tests |
| --- | --- | --- | --- | ---: |
| 1 | [01 Customer Support Assistant](week-1/01-customer-support/) | Express + Gemini SDK | `POST /support/reply` | 10 |
| 1 | [02 Interview Feedback System](week-1/02-interview-evaluator/) | Express + LangChain | `POST /interview/evaluate` | 12 |
| 1 | [03 Career Research Assistant](week-1/03-career-research/) | Express + LangChain agent + Tavily | `POST /career/analyze` | 16 |
| 1 | [04 University Helpdesk Agent](week-1/04-university-helpdesk/) | Express + custom Zod tool | `POST /helpdesk/chat` | 17 |
| 1 | [05 Smart Expense Assistant](week-1/05-expense-assistant/) | Express + four custom tools | `POST /expenses/chat` | 20 |
| 1 | [06 Shopping Advisor](week-1/06-shopping-advisor/) | Express + three tools + Tavily | `POST /shopping/chat` | 20 |
| 2 | [01 Study Plan Generator](week-2/01-study-plan-generator/) | MERN + LangChain | `/api/plans/preview`, `/api/plans/confirm` | 21 |
| 2 | [02 Interview Prep Workspace](week-2/02-interview-prep/) | MERN + LangChain | `/api/practice/generate`, `/api/practice/review` | 20 |
| 2 | [03 Project Review Dashboard](week-2/03-project-review/) | MERN + LangChain | `/api/submissions/:id/reviews`, `/api/reviews/:id/approve` | 20 |

156 tests in total, all passing without an API key: the model or agent is
injected as a fake, and the MERN apps run against an in-memory MongoDB.

## Quick start

```bash
cd week-1/01-customer-support
npm install
cp .env.example .env     # add GEMINI_API_KEY (week 1: 03 and 06 also need TAVILY_API_KEY)
npm test
npm start
```

Week 2 assignments have `server/` and `client/`; see each README.

## Keys

Never committed. Each folder has `.env.example`; real values go in `.env`, which
is gitignored.

## Evidence

Each assignment has a `scripts/collect-evidence.js`. With the server running and
`.env` filled:

```bash
npm run evidence
```

writes `evidence/live-run.md` with the brief's acceptance scenarios, real HTTP
status codes and responses, and for the agent assignments the terminal `[tool]`
lines that prove tool execution.

## Submission notes

- Week 1 follows the week-1 rubric (100 marks per assignment: functionality,
  LLM/agent implementation, accuracy, validation and errors, code quality).
- Week 2 follows the week-2 rubric (MERN persistence, AI integration, grounding,
  validation, organization) and states what the model does versus what JavaScript
  and the database enforce.
- Every app separates routes, services and prompts, validates before calling the
  model, returns 400/404/409/502/500 as the brief specifies, and keeps provider
  error text away from the client.
- The week 2 apps run in single-owner demo mode; the class app's session auth is
  out of the assignment's scope and each README says so.
