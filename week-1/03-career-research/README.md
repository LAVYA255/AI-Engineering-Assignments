# Assignment 03 - AI Career Research Assistant

Search-enabled agent that researches what the market currently asks for in a
target role, compares it with a student's skills and returns a learning roadmap
with the source URLs it actually retrieved. LangChain `createAgent()` + Tavily.

`POST /career/analyze`

## What the model does and what the code does

| Job | Who does it |
| --- | --- |
| Decide what to search for and run the search | Agent, through the Tavily tool |
| Summarise evidence and compare it with the profile | Gemini |
| Enforce required fields and types | JavaScript, before the agent runs |
| Keep retrieved page text as evidence, not instructions | System prompt rule |
| Return only the final answer, never tool payloads | `extractFinalText` in the service |
| Turn a search or model failure into a clean 502 | JavaScript, `try/catch` |

## Setup

```bash
npm install
cp .env.example .env      # add GEMINI_API_KEY and TAVILY_API_KEY
npm start                 # http://localhost:8103
npm test                  # 16 tests, no keys needed
```

| Variable | Meaning |
| --- | --- |
| `GEMINI_API_KEY` | Gemini key, server-side only |
| `TAVILY_API_KEY` | Tavily search key, server-side only |
| `GEMINI_MODEL` | Model id, default `gemini-3.5-flash-lite` |
| `PORT` | HTTP port, default 8103 |

## Request flow

```
Client
  |
  v
POST /career/analyze        route: zod validation (400 before any search)
  |
  v
careerService.analyze       builds the user prompt from the profile
  |
  v
careerAgent.invoke          createAgent({ model, tools: [TavilySearch] })
  |                         agent -> tool call -> Tavily -> tool result -> model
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
  server.js                     wires config, agent and service
  config.js                     env checks (both keys required)
  routes/career.routes.js       HTTP layer and validation
  services/
    career.agent.js             createAgent + Tavily, final-text extraction
    career.service.js           prompt -> agent -> final text
  prompts/career.prompt.js      system rules and the user prompt
test/career.test.js             16 tests
scripts/collect-evidence.js     live acceptance run
```

## API

### `POST /career/analyze`

```json
{
  "targetRole": "Backend Developer",
  "currentSkills": ["JavaScript", "Node.js", "Express", "MongoDB"],
  "experienceLevel": "fresher",
  "location": "India",
  "weeksAvailable": 6
}
```

- `currentSkills`: array of non-empty strings. An empty array means beginner.
- `experienceLevel`: `fresher`, `1-2 years` or `3+ years`.
- `weeksAvailable`: optional integer 1-52 (the brief's bonus); when present the
  roadmap spans that many weeks instead of four.

HTTP 200 returns `{ "response": "..." }` with six sections: market requirements
with sources, strengths, gaps and priorities, roadmap, project recommendations,
sources.

| Status | When |
| --- | --- |
| 200 | Answer produced |
| 400 | Missing or wrong-typed fields, unsupported experience level, bad `weeksAvailable`, malformed JSON |
| 502 | Agent/model failure, empty final answer |
| 404 | Unknown route |

## Where the keys live

Both keys are read once in `src/config.js` and passed to `createCareerAgent`.
They are never sent to the client, never logged, and `.env` is gitignored.

## What happens when search or the provider fails

The agent throws, the route catches it, logs the cause and returns 502. The
system prompt also tells the agent that if search returns nothing useful it must
say so instead of inventing market claims, so a soft search failure produces a
disclosed limitation rather than fabricated evidence.

## Tests

`npm test` (16 tests, fake agent, no keys):

1. valid profile returns 200 with only the final text
2. the user prompt carries role, skills, level and location
3. an empty skills array is allowed and described as beginner
4. `currentSkills` that is not an array returns 400
5. `currentSkills` containing a non-string returns 400
6. missing target role returns 400
7. unsupported experience level returns 400
8. `weeksAvailable` outside 1-52 or non-integer returns 400
9. `weeksAvailable` changes the roadmap instruction
10. agent failure returns 502 without leaking the cause
11. empty final answer returns 502
12. `extractFinalText` returns the last assistant message, not tool output
13. `messageText` joins content blocks and trims
14. the system prompt requires real source URLs and forbids invented links
15. the agent constructs without a network call
16. the user prompt differs with and without `weeksAvailable`

## Live evidence

```bash
npm start
npm run evidence
```

`evidence/live-run.md` records the five acceptance scenarios (frontend profile,
backend profile, AI Engineer with no AI skills, a different location, missing
target role) with the real HTTP responses. To demonstrate a search failure,
run once with an invalid `TAVILY_API_KEY`: the answer must disclose it rather
than invent evidence.

## Notes and limits

- The agent may choose not to call the tool. The system prompt requires search
  before market claims, and the live run is where that is checked.
- A returned URL is not proof a claim is supported; the brief says so and the
  prompt asks the model to say what it looked at.
- No memory between requests: every call is stateless.
