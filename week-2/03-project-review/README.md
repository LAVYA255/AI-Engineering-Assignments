# Week 2 Assignment 03 - AI Project Submission Review Dashboard

Instructor dashboard: save a rubric, add a synthetic submission, generate a
criterion-by-criterion draft review, edit it, then approve it explicitly. React
+ Express + Mongoose + LangChain Gemini.

## What the model does and what the code does

| Job | Who does it |
| --- | --- |
| Draft criterion-by-criterion observations and improvements | Gemini |
| Say "insufficient evidence" where the submission lacks proof | Prompt rule |
| Keep the rubric authoritative over submission text | Prompt structure: rubric first, submission fenced as data |
| Reject an unapproved review reaching the student | JavaScript: draft and approved are separate fields and states |
| Refuse a second approval | JavaScript, 409 |
| Mark the submission reviewed | JavaScript, only on approval |
| Create no review when the model fails | JavaScript, save only after a non-empty answer |
| Validate ids, text length and approval state | JavaScript and Mongoose |

## Setup

```bash
cd server
npm install
cp .env.example .env       # GEMINI_API_KEY, MONGODB_URI
npm run seed               # one rubric and one submission
npm run dev                # http://localhost:8203
npm test                   # 20 tests, in-memory MongoDB, no API key

cd ../client
npm install
npm run dev                # http://localhost:5175
npm run build
```

## API

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/rubrics` | create a rubric, 201 |
| GET | `/api/rubrics` | list rubrics, 200 |
| POST | `/api/submissions` | create a submission, 201 (status `pending`) |
| GET | `/api/submissions` | list submissions, 200 |
| POST | `/api/submissions/:id/reviews` | generate and save a draft, 201 |
| PATCH | `/api/reviews/:id/approve` | `{ finalFeedback }`, 200, sets review `approved` and submission `reviewed` |
| GET | `/api/submissions/:id/reviews` | drafts and approved reviews, 200 |

Status codes: 400 invalid input, 404 missing rubric/submission/review, 409 repeat
approval, 502 model failure or empty output, 500 database error.

### Data

- `Rubric`: title, criteria[{name, description}], assignmentInstructions
- `Submission`: rubricId, projectName, summary, codeExcerpt, status `pending|reviewed`
- `Review`: submissionId, draftFeedback, finalFeedback (null until approval), status `draft|approved`, timestamps

## Request flow

```
React dashboard
  |  pick submission (rubric loaded from the database, never from the client)
  v
POST /api/submissions/:id/reviews
  |  load submission -> load its rubric -> reviewer prompt
  v
Gemini -> non-empty draft -> Review.create(status draft) -> 201
  |                            (submission stays pending)
  |  instructor edits the text in the UI
  v
PATCH /api/reviews/:id/approve { finalFeedback }
  |  409 if already approved -> save finalFeedback separately
  |  review.status = approved, submission.status = reviewed
  v
200 approved review
```

## Architecture

```
server/src/
  app.js                        express app factory (models and reviewer injected)
  server.js                     real Mongo + ChatGoogle wiring
  config.js                     env checks
  errors.js                     AppError and ObjectId validation
  models/                       Rubric, Submission, Review
  prompts/review.prompt.js      system rules and the separated prompt builder
  services/
    llm.service.js              createLlm -> ChatGoogle
    reviewer.service.js         draft() with the empty-answer guard
    submission.service.js       loading, draft creation, approval, history
  routes/                       rubrics, submissions, reviews
client/src/
  App.jsx                       dashboard: submission picker, draft, approve, history
  services/api.js               fetch wrapper
```

## Tests

`npm test` (20 tests, in-memory MongoDB, fake model):

1. creating a rubric returns 201 and persists the criteria
2. missing criteria and blank instructions return 400
3. creating a submission returns 201 with status pending
4. a submission against an unknown rubric returns 404
5. blank project name or summary returns 400
6. listing submissions is newest first
7. generating a draft creates a draft and leaves the submission pending
8. a failed model call creates no review and leaves the submission pending
9. an empty model answer creates no review
10. approving stores final text separately and marks the submission reviewed
11. approving twice returns 409
12. approving with blank text returns 400 and keeps the draft
13. approving an unknown review returns 404, an invalid id 400
14. drafting against an unknown submission returns 404, an invalid id 400
15. history returns drafts and approved reviews for that submission only
16. history for an unknown submission returns 404
17. a database failure while saving a draft returns 500
18. the prompt keeps the rubric separate from the untrusted submission
19. the system prompt forbids inventing results or claiming to have run code
20. a summary-only submission reaches the model with no code excerpt

## Evidence

`server/evidence/live-run.md` (via `npm run evidence`) records a rubric, three
submissions (complete, summary-only, injection attempt), the drafts for each, an
approval, the repeat approval that must return 409, and the saved history.

## Notes and limits

- The model never sees the repository or runs anything; the prompt states that,
  and "insufficient evidence" is the required answer where the submission is thin.
- Draft and approved text are separate fields, so an unapproved draft cannot be
  mistaken for released feedback.
- Single-owner demo, no auth (see the Week 2 README).
