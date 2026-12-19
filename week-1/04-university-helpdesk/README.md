# Assignment 04 - AI University Helpdesk Agent

Agent that answers university policy questions by calling one custom tool over
fixed fictional data, instead of guessing. LangChain `createAgent()` + a Zod tool.

`POST /helpdesk/chat`

## What the model does and what the code does

| Job | Who does it |
| --- | --- |
| Understand the student's wording and pick a topic | Gemini |
| Decide that more than one lookup is needed | Gemini |
| Match the topic to the stored policy | JavaScript (`getUniversityInformation`) |
| Validate the tool argument | Zod, before the callback runs |
| Keep policies out of the prompt so the tool is actually used | JavaScript (system prompt has topic names only) |
| Log real tool executions | JavaScript (`[tool] ...` line per call) |
| Return only the final answer | `extractFinalText` |

## Setup

```bash
npm install
cp .env.example .env      # add GEMINI_API_KEY
npm start                 # http://localhost:8104
npm test                  # 17 tests, no key needed
```

## Request flow

```
Client
  |
  v
POST /helpdesk/chat           route: prompt must be a non-empty string, max 2000 chars
  |
  v
helpdeskService.answer        agent.invoke with the student prompt
  |
  v
createAgent                   system prompt: tool required for every policy fact
  |
  +--> get_university_information (Zod schema, topic: string)
  |        |
  |        v
  |    getUniversityInformation  alias map -> exact match -> not-found
  |        |
  |        v
  |    [tool] log line + JSON result
  |
  v
extractFinalText              last assistant message
  |
  v
200 { response }   or   502 { error }
```

## Architecture

```
src/
  app.js                          express app factory
  server.js                       wires config, tool, agent, service
  config.js                       env checks
  routes/helpdesk.routes.js       HTTP layer and validation
  tools/university.tool.js        LangChain tool wrapper with Zod schema and logging
  services/
    university.lookup.js          deterministic lookup and alias map
    helpdesk.agent.js             createAgent + final-text extraction
    helpdesk.service.js           agent call and empty-answer guard
  prompts/helpdesk.prompt.js      system rules (no policy values inside)
  data/university.data.js         the fictional policy data
test/helpdesk.test.js             17 tests
scripts/collect-evidence.js       live acceptance run
```

## API

### `POST /helpdesk/chat`

```json
{ "prompt": "What happens if my attendance is 70%?" }
```

HTTP 200:

```json
{ "response": "The university requires at least 75% attendance, so 70% is below the minimum. Please contact academic administration for guidance." }
```

| Status | When |
| --- | --- |
| 200 | Answer produced |
| 400 | Prompt missing, blank, not a string or over 2000 characters; malformed JSON |
| 502 | Model call failed or returned empty text |
| 404 | Unknown route |

## The tool

| Name | Input | Output |
| --- | --- | --- |
| `get_university_information` | `topic: string` | JSON: `{ found: true, topic, information }` or `{ found: false, topic, message }` |

Matching order: normalize (lowercase, trim, collapse spaces) -> exact topic match
-> alias map (for example "exam dates" -> `examination`, "semester fee payment"
-> `fees`) -> not-found. The not-found result tells the agent to say the
information is unavailable, so an unknown question cannot turn into an invented
policy.

## Where the API key lives

`GEMINI_API_KEY` is read in `src/config.js`, passed to `ChatGoogle` inside
`createHelpdeskAgent`, and never returned to a client or logged. `.env` is
gitignored.

## What happens when the provider fails

The agent throws, the route catches it, logs the reason server-side and returns
502 with a generic message. An empty completion is a 502 too, at both the agent
wrapper and the service.

## Tests

`npm test` (17 tests):

1. exact topic returns the exact policy
2. case, spacing and paraphrase all resolve
3. unknown topic returns a not-found result
4. blank topic returns not-found
5. every seeded topic is retrievable
6. the tool returns JSON for a valid topic
7. the tool reports not-found rather than inventing a policy
8. the tool logs each real execution
9. the tool rejects a non-string topic through Zod
10. valid prompt returns 200 with the final answer only
11. empty prompt returns 400 with no agent call
12. over-long prompt returns 400
13. agent failure returns 502 without leaking the cause
14. empty final answer returns 502
15. the system prompt names the tool but contains no policy values
16. `extractFinalText` ignores tool messages
17. the agent constructs with the custom tool without a network call

## Live evidence

```bash
npm start          # leave the terminal open: tool log lines print there
npm run evidence
```

`evidence/live-run.md` records the seven acceptance prompts (library at 9 PM,
fee deadline, 70% attendance, exams and fees together, unknown topic,
scholarship at 9.2 CGPA, empty prompt) with real responses. Copy the
`[tool] get_university_information topic="..."` lines from the server terminal
into the placeholder block: that is the tool-execution evidence the brief asks
for.

## Notes and limits

- The data is the assignment's fictional dataset; changing it changes answers
  without touching the model or retraining anything.
- The agent may answer a general question (for example "what is a library?")
  without a tool call. The prompt limits that to non-university facts.
- Tool sequence and wording vary between runs; the brief says to grade
  observable behaviour, not identical text.
