# Week 2 Assignment 01 - Personalized AI Study Plan Generator

Extension of the class StudyPilot plan generator: a learner previews a
day-wise plan for a saved goal, regenerates it if unhappy, and saves it only
when they confirm. React + Express + Mongoose + the class LangChain Gemini
planner.

`POST /api/plans/preview` and `POST /api/plans/confirm`

## What is reused from StudyPilot and what is new

| Part | Where it comes from |
| --- | --- |
| `StudyGoal` schema (subject, topics, deadline, hoursPerDay, proficiency, status) | class StudyPilot model, unchanged |
| `StudyPlan` schema (goalId, title, generatedPlan, source, tasks) | class StudyPilot model, unchanged |
| Planner system prompt and the dynamic prompt builder | class `prompts/GoalPrompt.js`, unchanged |
| Planner call shape (system + user message, `llm.invoke`, empty-answer guard) | class `services/planner.service.js`, wrapped in a factory so tests can inject a fake model |
| Preview / confirm split, goal versioning, stale-preview rejection | **new** (this assignment) |
| React Plans page with preview, regenerate, edit and confirm | **new** |

Deliberately out of scope: the class app's cookie-session auth and chat. This
assignment is a single-owner demo, so every request works against one owner id
from `DEMO_OWNER_ID` (defaults to a fixed ObjectId). The brief only asks for the
plan generator, and the README says so rather than pretending auth exists.

## What the model does and what the code does

| Job | Who does it |
| --- | --- |
| Write the day-wise plan text | Gemini via LangChain |
| Decide the number of days and the hour budget | JavaScript, from the goal and today's UTC date |
| Reject a past deadline or a plan over 30 days | JavaScript, before the model call |
| Reject a preview from an edited goal | JavaScript, goal version comparison |
| Enforce the 50,000 character limit | JavaScript, on confirm |
| Save a plan | Mongoose, only on confirm |

## Setup

```bash
# API
cd server
npm install
cp .env.example .env       # GEMINI_API_KEY, MONGODB_URI
npm run seed               # optional: one demo goal
npm run dev                # http://localhost:8201
npm test                   # 18 tests, in-memory MongoDB, no API key

# UI
cd ../client
npm install
npm run dev                # http://localhost:5173, proxies /api to 8201
npm run build              # production build check
```

| Variable | Meaning |
| --- | --- |
| `GEMINI_API_KEY` | Gemini key, server-side only |
| `GEMINI_MODEL` | Model id, default `gemini-3.5-flash-lite` |
| `MONGODB_URI` | MongoDB connection string |
| `PORT` | API port, default 8201 |
| `DEMO_OWNER_ID` | Optional 24-hex owner id for the single-owner demo |

## API

### `GET /api/goals`
Lists goals with `subject`, `topics`, `deadline`, `hoursPerDay`, `proficiency`,
`updatedAt`. The UI uses `updatedAt` as the goal version.

### `POST /api/goals`
Creates a goal. Body: `{ subject, topics[], deadline, hoursPerDay, proficiency }`.
Validation: subject 1-120 chars, topics non-empty array of non-empty strings,
`hoursPerDay` 0.5-24, proficiency in `Beginner|Intermediate|Advanced`, deadline
a valid date. 201 on success, 400 on bad input.

### `POST /api/plans/preview`
```json
{ "goalId": "66f1c2b3a4d5e6f7a8b9c0d1" }
```
200:
```json
{
  "goalId": "66f1c2b3a4d5e6f7a8b9c0d1",
  "days": 5,
  "availableHours": 7.5,
  "goalVersion": "2026-12-19T10:00:00.000Z",
  "generatedPlan": "Day 1: ..."
}
```
Preview never writes to MongoDB. Errors: 400 invalid id, 400 past deadline or
over 30 days, 404 unknown goal, 502 model failure or empty output.

### `POST /api/plans/confirm`
```json
{ "goalId": "...", "goalVersion": "2026-12-19T10:00:00.000Z", "generatedPlan": "Day 1: ..." }
```
201: the saved plan document with `source: "ai"`, the same `goalId` and the same
text. The saved text is the student-approved editable draft, not verified model
output. Errors: 400 invalid id, 400 blank text or text over 50,000 characters,
404 unknown goal, 409 stale preview (goal edited after preview), 502 never
applies here because confirm does not call the model, 500 on a database error.

### `GET /api/plans?goalId=...`
Lists saved plans for a goal, newest first.

## Request flow

```
React Plans page
  |  select goal
  v
POST /api/plans/preview
  |  validate id -> load goal -> inclusive UTC day count -> reject past/over 30
  v
planner.generateStudyPlan(goal, days)      LangChain ChatGoogle, class prompt
  |
  v
200 { generatedPlan, days, availableHours, goalVersion }   (nothing saved)
  |
  |  student reads, edits, regenerates or confirms
  v
POST /api/plans/confirm
  |  validate text and length -> reload goal -> compare goalVersion
  |  409 if the goal changed -> recompute window -> StudyPlan.create
  v
201 saved plan (source: "ai")
```

## Architecture

```
server/src/
  app.js                     express app factory (deps injected)
  server.js                  real config, ChatGoogle, Mongo connection
  config.js                  env checks
  models/StudyGoal.js        class schema
  models/StudyPlan.js        class schema
  prompts/GoalPrompt.js      class prompt text and prompt builder
  services/
    llm.service.js           createLlm -> ChatGoogle
    planner.service.js       createPlanner -> generateStudyPlan(goal, days)
    plan.service.js          day maths, preview, confirm, typed errors
  routes/goals.routes.js     goal CRUD for the demo
  routes/plans.routes.js     preview, confirm, list
  seed.js                    one demo goal
client/src/
  App.jsx                    layout
  pages/Plans.jsx            goal picker, preview, edit, confirm, error states
  services/api.js            fetch wrapper
```

## Tests

`npm test` in `server/` runs 18 tests against an in-memory MongoDB:

1. inclusive day count for a deadline four days away is 5 and 7.5 hours
2. deadline today gives a one-day plan
3. a past deadline returns 400 and never calls the model
4. a deadline over 30 days returns 400 and never calls the model
5. preview returns the plan without creating a StudyPlan document
6. regenerating twice still creates no documents
7. confirm saves one plan with `source: "ai"` and the right `goalId`
8. the saved text matches what was approved
9. blank text returns 400
10. text over 50,000 characters returns 400
11. a stale `goalVersion` returns 409 and saves nothing
12. an invalid goal id returns 400
13. an unknown goal id returns 404
14. an empty model answer returns 502 and saves nothing
15. a model failure returns 502 and saves nothing
16. a database failure on save returns 500
17. editing a goal changes `updatedAt`, so the old preview cannot be confirmed
18. listing plans for a goal returns only that goal's plans, newest first

## Where the API key lives

`GEMINI_API_KEY` is read in `server/src/config.js`, passed to `createLlm`, and
never returned or logged. `.env` is gitignored; `.env.example` has placeholders.

## Evidence

`server/evidence/` holds the request/response transcript from a live run
(`npm run evidence` with the server up and `.env` filled), plus the pre-confirm
and post-confirm document counts that show preview wrote nothing.

## Notes and limits

- Day maths uses UTC midnight for both dates, so a plan does not shift with the
  server's local timezone.
- Confirmation does not call the model again: it saves the approved draft, which
  is why a stale preview must be rejected instead of silently re-generated.
- The UI has no auth, matching the single-owner demo scope above.
