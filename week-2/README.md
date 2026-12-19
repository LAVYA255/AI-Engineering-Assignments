# AI Engineering - Week 2 assignments

Three MERN applications from the Week 2 brief (class 3: integrating AI into real
applications).

| # | Assignment | AI work | Endpoints | Tests |
| --- | --- | --- | --- | ---: |
| 01 | [Personalized AI Study Plan Generator](01-study-plan-generator/) | preview/confirm plan generation over MongoDB goals | `/api/goals`, `/api/plans/preview`, `/api/plans/confirm` | 21 |
| 02 | [AI Interview Preparation Workspace](02-interview-prep/) | separate interviewer and evaluator prompts, saved feedback | `/api/profiles`, `/api/practice/generate`, `/api/practice/review` | 20 |
| 03 | [AI Project Submission Review Dashboard](03-project-review/) | rubric-grounded draft review with human approval | `/api/rubrics`, `/api/submissions`, `/api/reviews/:id/approve` | 20 |

Each folder has `server/` (Express + Mongoose + LangChain Gemini) and `client/`
(React + Vite), with its own `README.md`, `.env.example` and `.gitignore`.

## Running one assignment

```bash
cd 01-study-plan-generator/server
npm install && cp .env.example .env    # add GEMINI_API_KEY and MONGODB_URI
npm run dev                            # API on 8201
npm test                               # in-memory MongoDB, no key needed

cd ../client
npm install && npm run dev             # UI on 5173
```

Ports: 01 on 8201/5173, 02 on 8202/5174, 03 on 8203/5175.

## Test approach

`npm test` in each `server/` starts an in-memory MongoDB (`mongodb-memory-server`)
and a real Express app on an ephemeral port, with the model injected as a fake.
That covers validation, status codes, persistence rules (preview saves nothing,
failed AI saves nothing, stale preview is rejected), prompt construction and
error mapping without a key or a network call.

`npm run evidence` against a running server writes `server/evidence/live-run.md`
with the real request/response transcript for the rubric's screenshots or
sanitised evidence requirement.

## Scope note

The class StudyPilot app uses cookie-session auth. These three assignments run in
single-owner demo mode (`DEMO_OWNER_ID`), because auth is not part of the Week 2
brief. Each README states that instead of implying auth exists.
