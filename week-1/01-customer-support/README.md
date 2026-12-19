# Assignment 01 - AI Customer Support Assistant

Backend that drafts a customer support reply grounded in a fixed company policy.
Built with Node.js, Express and the native Gemini SDK (`@google/genai`).

`POST /support/reply`

## What the model does and what the code does

| Job | Who does it |
| --- | --- |
| Decide the wording, tone and empathy of the reply | Gemini |
| Enforce the allowed tones (`professional`, `friendly`, `apologetic`) | JavaScript, before the model call |
| Reject missing or blank fields | JavaScript, before the model call |
| Supply the policy facts | JavaScript, as fixed prompt context |
| Keep the API key off the client | JavaScript, server-side env var only |
| Turn a provider failure into a clean error | JavaScript, `try/catch` around the provider call |

The model never decides whether a request is valid, and the route never talks to
Gemini directly.

## Setup

```bash
npm install
cp .env.example .env      # then put your Gemini key in .env
npm start                 # http://localhost:8101
npm test                  # 10 tests, no API key needed
```

`.env` is gitignored. `.env.example` holds placeholders only.

| Variable | Meaning |
| --- | --- |
| `GEMINI_API_KEY` | Gemini API key (server-side only) |
| `GEMINI_MODEL` | Model id, default `gemini-3.5-flash-lite` |
| `PORT` | HTTP port, default 8101 |

## Request flow

```
Client
  |
  v
POST /support/reply            route: validate body with zod
  |                            400 on bad input (no model call)
  v
supportService.generateReply   service: build the prompt
  |
  v
buildSupportPrompt             prompt: policy + tone + complaint as labelled data
  |
  v
geminiProvider.generate        @google/genai client, created once at startup
  |
  v
Gemini API  ------------------+
  |                           |
  v                           v
200 { response }          502 { error } on provider failure or empty text
```

## Architecture

```
src/
  app.js                      express app factory (dependency injection)
  server.js                   wires real config, provider and service, listens
  config.js                   reads and checks env vars in one place
  routes/support.routes.js    HTTP layer: validation, status codes
  services/
    support.service.js        business layer: builds prompt, calls provider
    gemini.provider.js        provider layer: one Gemini client, text extraction
  prompts/support.prompt.js   policy text and prompt construction
test/
  support.test.js             HTTP-level tests with a fake provider
scripts/collect-evidence.js   sends the acceptance scenarios to a running server
```

## API

### `POST /support/reply`

Request:

```json
{
  "customerName": "Rahul",
  "complaint": "I received a damaged product yesterday.",
  "tone": "professional"
}
```

Success, HTTP 200:

```json
{
  "response": "Dear Rahul, we are sorry the product arrived damaged. Damaged products are eligible for replacement after verification, so please share your order details and a photograph of the damage and we will arrange it."
}
```

| Status | When |
| --- | --- |
| 200 | Reply generated |
| 400 | `customerName`, `complaint` or `tone` missing, blank or unsupported; also malformed JSON |
| 502 | Provider call failed or returned empty text |
| 404 | Unknown route |

`GET /health` returns `{ "status": "ok" }`.

## Where the API key lives

Only in `.env` on the server, read once in `src/config.js` and passed to the SDK
client in `src/services/gemini.provider.js`. It is never sent to a client, never
logged, and never part of a response. `.env` is in `.gitignore`.

## What happens when the provider fails

`geminiProvider.generate` throws, the route catches it, logs the real reason on
the server, and returns HTTP 502 with a generic message. No provider text, stack
trace or key fragment reaches the client. Tests cover both a thrown provider
error and an empty completion.

## Tests

`npm test` runs ten HTTP-level tests with a fake provider, so no key is needed:

1. valid request returns 200 and only a `response` field
2. the prompt carries every policy line, the tone and the complaint as labelled data
3. blank complaint returns 400 and the provider is never called
4. missing customer name returns 400
5. unsupported tone returns 400 and names the allowed tones
6. provider failure returns 502 without leaking the error text
7. empty model answer returns 502
8. an instruction hidden inside the complaint stays data, below the policy section
9. the three tones produce three different prompts
10. malformed JSON returns 400, not 500

## Live evidence

With `.env` filled and the server running:

```bash
npm run evidence
```

writes `evidence/live-run.md` with the six acceptance scenarios from the brief
(damaged product, return after 15 days, refund pending, empty complaint,
INR 10,000 compensation demand, cancelling a shipped order) and the exact JSON
each one returned. Screenshots of the same calls can go in `evidence/`.

## Notes and limits

- The policy list is fixed business data in `prompts/support.prompt.js`. Changing
  it changes the answers without retraining anything.
- The model can still word a refusal badly. The prompt forbids inventing
  policies, approvals or compensation, and the acceptance scenarios check the
  observable behaviour, but wording is not deterministic.
- No frontend, database, auth or RAG: the brief puts those later in the course.
