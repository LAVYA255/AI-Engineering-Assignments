# Assignment 06 - AI Shopping Advisor and Market Comparison Agent

Agent that combines three custom store tools with Tavily web search: store facts
come from the catalogue, external prices come from search, and the two are never
mixed up. LangChain `createAgent()`.

`POST /shopping/chat`

## What the model does and what the code does

| Job | Who does it |
| --- | --- |
| Understand the request and choose tools | Gemini |
| Apply category, budget and RAM filters | JavaScript (`filterProducts`) |
| Decide whether external research is needed | Gemini, constrained by the prompt |
| Retrieve external prices | Tavily |
| Keep store price separate from external price | Prompt rule, and separate tools |
| Disclose out-of-stock items | Tool returns `inStock`, prompt forbids presenting them as purchasable |
| Log each store tool execution | JavaScript |

## Setup

```bash
npm install
cp .env.example .env      # add GEMINI_API_KEY and TAVILY_API_KEY
npm start                 # http://localhost:8106
npm test                  # 20 tests, no keys needed
```

## Request flow

```
Client
  |
  v
POST /shopping/chat          route: prompt non-empty string, max 2000 chars
  |
  v
shoppingService.answer       agent.invoke(prompt)
  |
  v
createAgent                  system prompt: store facts vs web evidence
  |
  +--> search_product      -> store price, stock, RAM
  +--> filter_products     -> matches with stock, inclusive maxPrice
  +--> check_stock         -> availability
  +--> Tavily search       -> external prices, only when comparison is asked
  |
  v
extractFinalText             last assistant message
  |
  v
200 { response }   or   502 { error }
```

## Architecture

```
src/
  app.js                        express app factory
  server.js                     wires config, three tools, Tavily, agent
  config.js                     env checks (both keys required)
  routes/shopping.routes.js     HTTP layer and validation
  tools/catalog.tools.js        three LangChain tools with Zod schemas and logging
  services/
    catalog.js                  deterministic store logic (search, filter, stock)
    shopping.agent.js           createAgent with three tools + Tavily
    shopping.service.js         agent call and empty-answer guard
  prompts/shopping.prompt.js    system rules
  data/products.data.js         the assignment's fictional catalogue
test/shopping.test.js           20 tests
scripts/collect-evidence.js     live acceptance run
```

## Tool contracts

| Tool | Type | Input | Output |
| --- | --- | --- | --- |
| `search_product` | Custom | `{ productName: string }` | `{ found, product: { name, price, stock, inStock, ram } }` |
| `filter_products` | Custom | `{ category: string, maxPrice?: number, minRamGB?: number }` | `{ category, count, products[] }` with stock on each |
| `check_stock` | Custom | `{ productName: string }` | `{ name, stock, inStock, message }` |
| Tavily search | External | query | external results with URLs |

`maxPrice` is inclusive. A RAM minimum excludes products without a RAM field
(accessories). Out-of-stock matches are returned with `inStock: false` so the
model can disclose them instead of recommending them.

## API

### `POST /shopping/chat`

```json
{ "prompt": "I am a software engineering student looking for a laptop within 60000 with at least 16GB RAM. What should I buy from your store?" }
```

HTTP 200:

```json
{ "response": "The ASUS Vivobook costs INR 55,000, has 16GB RAM and is in stock. The Dell Inspiron also meets the budget and RAM requirements but is out of stock." }
```

| Status | When |
| --- | --- |
| 200 | Answer produced |
| 400 | Prompt missing, blank, not a string or over 2000 characters; malformed JSON |
| 502 | Model or search failure, or empty answer |
| 404 | Unknown route |

## Where the keys live

`GEMINI_API_KEY` and `TAVILY_API_KEY` are read once in `src/config.js` and passed
to the agent factory. Neither reaches a client or a log line. `.env` is gitignored.

## What happens when the provider fails

The agent throws, the route logs the cause and returns 502. Store facts do not
depend on the provider, so a search outage cannot corrupt a price or a stock
number; the prompt also forbids inventing external evidence when search fails.

## Tests

`npm test` (20 tests):

1. MacBook Air price comes from store data
2. product search tolerates case and partial names
3. unknown product returns not-found, no price
4. laptops at or under INR 60,000 returns Lenovo, ASUS and Dell with stock
5. `maxPrice` is inclusive at the boundary
6. 16GB and under INR 60,000 returns ASUS and Dell
7. accessories are excluded when a RAM minimum is applied
8. an empty category result returns an empty list
9. invalid filter arguments are reported, not guessed
10. Dell is out of stock and the message says not to present it as purchasable
11. `parseRamGb` reads the stored string
12. the three tools agree with the plain functions
13. each store tool logs its own line
14. the system prompt separates store facts from web evidence
15. valid prompt returns 200 with the final answer only
16. empty prompt returns 400 with no agent call
17. agent failure returns 502 without leaking the cause
18. empty final answer returns 502
19. `extractFinalText` ignores tool output
20. the agent constructs with three store tools plus Tavily without a network call

## Live evidence

```bash
npm start        # keep the terminal for [tool] lines
npm run evidence
```

`evidence/live-run.md` records the seven acceptance prompts plus an empty prompt.
The external-comparison case is the one to check for real source links: the
answer must label store price and external price separately.

## Notes and limits

- The catalogue is the assignment's fictional data.
- The model may search more or less than expected; the prompt says search is for
  comparisons only. Tool sequence varies between runs, as the brief allows.
- The bonus bundle-price tool is not implemented.
