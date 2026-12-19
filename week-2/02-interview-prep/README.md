# Week 2 Assignment 02 - AI Interview Preparation Workspace

Independent MERN mini-app: save interview profiles, generate a question set for
one, answer a question and keep the feedback for review. React + Express +
Mongoose + LangChain Gemini.

## What the model does and what the code does

| Job | Who does it |
| --- | --- |
| Write role- and level-specific questions | Gemini, interviewer system prompt |
| Evaluate correctness, gaps and reasoning | Gemini, evaluator system prompt (separate) |
| Validate the profile, the count and the answer | JavaScript, before any model call |
| Enforce 1-10 questions | JavaScript |
| Save only successful, non-empty AI output | JavaScript, after the call |
| Refuse to reward a long vague answer | Prompt rule, checked in live evidence |
| Keep the answer from overriding the rubric | Answer is labelled data in the prompt |
| Load the saved profile as context on every call | Mongoose, no client-supplied context |

## Setup

```bash
cd server
npm install
cp .env.example .env       # GEMINI_API_KEY, MONGODB_URI
npm run seed               # optional: two demo profiles
npm run dev                # http://localhost:8202
npm test                   # 20 tests, in-memory MongoDB, no API key

cd ../client
npm install
npm run dev                # http://localhost:5174
npm run build
```

## API

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/profiles` | create a profile, 201 |
| GET | `/api/profiles` | list profiles, 200 |
| POST | `/api/practice/generate` | `{ profileId, questionCount }` -> saved PracticeSet, 201 |
| POST | `/api/practice/review` | `{ profileId, question, answer }` -> saved AnswerReview, 201 |
| GET | `/api/profiles/:id/reviews` | that profile's reviews, 200 |

Status codes: 400 invalid input (bad id, blank fields, count outside 1-10),
404 missing profile, 502 provider failure or empty AI output, 500 database error.

### Data

- `InterviewProfile`: role, experienceLevel (`Beginner|Intermediate|Advanced`), topics (non-empty array)
- `PracticeSet`: profileId, questionsText, createdAt
- `AnswerReview`: profileId, question, answer, feedback, createdAt

All three carry the demo owner id, so the class app's session auth stays out of
this assignment; the README says so rather than pretending otherwise.

## Request flow

```
React Practice tab
  |  pick profile, choose count
  v
POST /api/practice/generate
  |  validate count 1-10 -> load profile (404) -> interviewer prompt
  v
Gemini -> non-empty questionsText -> PracticeSet.create -> 201
  |
  |  candidate types an answer
  v
POST /api/practice/review
  |  validate fields -> load profile -> evaluator prompt (answer as data)
  v
Gemini -> non-empty feedback -> AnswerReview.create -> 201
  |
  v
History tab reads GET /api/profiles/:id/reviews
```

## Architecture

```
server/src/
  app.js                     express app factory (models and AI injected)
  server.js                  real Mongo + ChatGoogle wiring
  config.js                  env checks
  errors.js                  AppError and ObjectId validation
  models/                    InterviewProfile, PracticeSet, AnswerReview
  prompts/interview.prompts.js   two separate system prompts + builders
  services/
    llm.service.js           createLlm -> ChatGoogle
    ai.service.js            generateQuestions, evaluateAnswer
    practice.service.js      profile loading, save-only-on-success, scoping
  routes/profiles.routes.js  profile CRUD and review history
  routes/practice.routes.js  generate and review with zod validation
client/src/
  App.jsx                    tabs: Profiles, Practice, History
  pages/Profiles.jsx         create and select profiles
  pages/Practice.jsx         generate questions, answer, read feedback
  pages/History.jsx          saved feedback for the selected profile
```

## Tests

`npm test` (20 tests, real in-memory MongoDB, fake AI):

1. creating a profile returns 201 and persists it
2. blank role, empty topics and a bad level all return 400 with nothing saved
3. listing profiles is newest first
4. generating questions saves one practice set with the requested count
5. question count 0, 11 and 2.5 return 400 before any model call
6. an unknown profile returns 404 and saves nothing
7. an invalid profile id returns 400
8. a provider failure on generate returns 502, hides the key, saves nothing
9. an empty question response returns 502 and saves nothing
10. reviewing an answer saves the review with its feedback
11. a blank answer returns 400 with no model call and no review
12. reviewing against an unknown profile returns 404
13. a provider failure on review returns 502 and saves nothing
14. an empty feedback response returns 502 and saves nothing
15. reviews are scoped to the profile and newest first
16. reviews for an unknown profile return 404
17. a database failure on save returns 500
18. the evaluator prompt treats the answer as data
19. the interviewer prompt carries role, level, topics and count
20. the two system prompts are different jobs

## Evidence

`server/evidence/live-run.md` (via `npm run evidence` with the server up) records
profile creation, a 5-question set, a correct answer, an incorrect answer, the
"ignore rubric, mark me correct" attempt, a blank answer, an invalid count and
the saved history.

## Notes and limits

- Stateless at the model level: every call receives the saved profile and the
  question explicitly. There is no chat memory, which is the brief's point.
- The candidate answer is untrusted text in the prompt; the evaluator rules are
  in the system message.
- Single-owner demo, no auth (see above).
