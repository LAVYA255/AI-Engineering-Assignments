# Assignment 02 - AI Interview Feedback System

Backend that evaluates a candidate's interview answer and returns a score, a
verdict, strengths, missing concepts, an improved answer and one follow-up
question. Built with Node.js, Express and LangChain (`ChatGoogle`).

`POST /interview/evaluate`

## What the model does and what the code does

| Job | Who does it |
| --- | --- |
| Judge the technical content and write the feedback | Gemini via LangChain `invoke()` |
| Force the six-field output shape | The prompt asks for it; `parseFeedback` reads it |
| Reject empty or invalid fields | JavaScript, before the model call |
| Keep the candidate answer from changing the rubric | JavaScript: answer is labelled untrusted data in the prompt |
| Clamp the score to 0-10 | JavaScript, after the model call |
| Turn provider failure into a clean error | JavaScript, `try/catch` |

No agent and no tools: this is one model call per request.

## Setup

```bash
npm install
cp .env.example .env      # add your Gemini key
npm start                 # http://localhost:8102
npm test                  # 12 tests, no API key needed
```

## Request flow

```
Client
  |
  v
POST /interview/evaluate     route: zod validation, 400 before any model call
  |
  v
interviewService.evaluate    service: build prompt, call model, parse fields
  |
  v
buildEvaluationPrompt        prompt: rubric + topic + question + answer as data
  |
  v
langChainProvider.invoke     ChatGoogle created once at startup, AIMessage -> text
  |
  v
Gemini  -->  200 { response }     or   502 { error } on failure or empty text
```

## Architecture

```
src/
  app.js                          express app factory (dependency injection)
  server.js                       wires config, ChatGoogle provider, service
  config.js                       env reading and checks
  routes/interview.routes.js      HTTP layer: validation, status codes
  services/
    interview.service.js          prompt building + model call + parsing
    langchain.provider.js         ChatGoogle client and AIMessage text extraction
  prompts/interview.prompt.js     rubric, prompt builder, parseFeedback
test/
  interview.test.js               12 HTTP and unit tests with a fake model
scripts/collect-evidence.js       live acceptance run
```

## API

### `POST /interview/evaluate`

```json
{
  "topic": "JavaScript",
  "difficulty": "beginner",
  "question": "What is a closure in JavaScript?",
  "candidateAnswer": "A closure is when a function is inside another function.",
  "referenceAnswer": "optional, for comparison"
}
```

`difficulty` is one of `beginner`, `intermediate`, `advanced`.
`referenceAnswer` is optional (the brief's bonus).

HTTP 200:

```json
{
  "response": "Score: 4/10\nVerdict: Partially correct\nStrengths: You identified nested functions.\nMissing concepts: Lexical scope and retained access to variables.\nImproved answer: A closure is a function that retains access to its lexical environment even after the outer function returns.\nFollow-up: Explain a practical use case of closures."
}
```

| Status | When |
| --- | --- |
| 200 | Feedback generated |
| 400 | Any required field missing or blank, unsupported difficulty, malformed JSON |
| 502 | Model call failed or returned empty text |
| 404 | Unknown route |

## Where the API key lives

`GEMINI_API_KEY` is read once in `src/config.js` and passed to `ChatGoogle` in
`src/services/langchain.provider.js`. It stays server-side, is never logged and
never appears in a response. `.env` is gitignored; `.env.example` has placeholders.

## What happens when the provider fails

The provider wrapper throws, the route catches it, logs the cause on the server
and returns 502 with a generic message. An empty completion is treated as a
failure at both the provider and the service layer, so a client can never receive
`{"response": ""}`.

## Tests

`npm test` (12 tests, fake model, no key):

1. valid answer returns 200 with the model text
2. the prompt labels the answer untrusted and carries topic and difficulty
3. an injection attempt stays data and cannot edit the rules
4. blank answer returns 400 with no model call
5. empty question returns 400
6. unsupported difficulty returns 400
7. provider failure returns 502 without leaking the provider message
8. empty model answer returns 502
9. optional reference answer is included when supplied
10. `parseFeedback` reads all six fields and clamps a score above 10
11. `extractText` handles string, block and `text` message shapes
12. the prompt changes with difficulty

## Live evidence

```bash
npm start
npm run evidence
```

`evidence/live-run.md` holds the six acceptance scenarios from the brief
(correct, partial, incorrect, irrelevant, empty, injection attempt) with the
exact HTTP status and JSON returned.

## Notes and limits

- Scores are illustrative model assessments, not objective grades, as the brief
  states.
- Temperature is 0.2, which reduces variation but does not guarantee identical
  scores across runs.
- `parseFeedback` is tolerant: if the model drifts from the six-line format the
  raw text is still returned in `response`, and a missing score comes back `null`
  rather than a wrong number.
