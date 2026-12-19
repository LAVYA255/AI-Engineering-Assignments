import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { createShoppingService } from "../src/services/shopping.service.js";
import { createShoppingAgent, extractFinalText } from "../src/services/shopping.agent.js";
import { createCatalogTools } from "../src/tools/catalog.tools.js";
import { searchProduct, filterProducts, checkStock, parseRamGb } from "../src/services/catalog.js";
import { products } from "../src/data/products.data.js";
import { buildSystemPrompt } from "../src/prompts/shopping.prompt.js";
import { startTestServer, silentLogger } from "./helpers.js";

const quiet = { log() {}, error() {} };

function fakeAgent(handler) {
  const calls = [];
  return {
    calls,
    async invoke(prompt) {
      calls.push(prompt);
      return handler(prompt, calls.length);
    },
  };
}

const reply = (text) => ({
  messages: [
    { role: "user", content: "question" },
    { role: "ai", content: [{ text: "lookup" }], tool_calls: [{ name: "filter_products" }] },
    { role: "tool", content: '{"count":3}' },
    { role: "ai", content: text },
  ],
});

async function withServer(handler, run) {
  const agent = fakeAgent(handler);
  const shoppingService = createShoppingService({ agent });
  const app = createApp({ shoppingService, logger: silentLogger });
  const server = await startTestServer(app);
  try {
    await run({ server, agent });
  } finally {
    await server.close();
  }
}

test("MacBook Air price comes from the store data", () => {
  const result = searchProduct(products, "MacBook Air");
  assert.equal(result.found, true);
  assert.equal(result.product.price, 90000);
  assert.equal(result.product.inStock, true);
});

test("product search tolerates case and partial names", () => {
  assert.equal(searchProduct(products, "  asus vivobook ").product.price, 55000);
  assert.equal(searchProduct(products, "vivobook").product.name, "ASUS Vivobook");
});

test("an unknown product returns not-found, not a price", () => {
  const result = searchProduct(products, "HP Pavilion");
  assert.equal(result.found, false);
  assert.equal(result.product, undefined);
});

test("laptops at or below INR 60,000 returns Lenovo, ASUS and Dell with stock", () => {
  const result = filterProducts(products, { category: "laptop", maxPrice: 60000 });
  assert.equal(result.count, 3);
  const names = result.products.map((p) => p.name).sort();
  assert.deepEqual(names, ["ASUS Vivobook", "Dell Inspiron", "Lenovo IdeaPad"]);
  const dell = result.products.find((p) => p.name === "Dell Inspiron");
  assert.equal(dell.inStock, false);
  assert.equal(dell.stock, 0);
});

test("maxPrice is inclusive at the boundary", () => {
  const atBoundary = filterProducts(products, { category: "laptop", maxPrice: 55000 });
  assert.ok(atBoundary.products.some((p) => p.name === "ASUS Vivobook"));
  const justBelow = filterProducts(products, { category: "laptop", maxPrice: 54999 });
  assert.ok(!justBelow.products.some((p) => p.name === "ASUS Vivobook"));
});

test("16GB and under INR 60,000 returns ASUS (in stock) and Dell (out of stock)", () => {
  const result = filterProducts(products, { category: "laptop", maxPrice: 60000, minRamGB: 16 });
  assert.equal(result.count, 2);
  const names = result.products.map((p) => p.name).sort();
  assert.deepEqual(names, ["ASUS Vivobook", "Dell Inspiron"]);
});

test("accessories are excluded when a RAM minimum is applied", () => {
  const result = filterProducts(products, { category: "accessories", minRamGB: 8 });
  assert.equal(result.count, 0);
});

test("a category with no products returns an empty list", () => {
  const result = filterProducts(products, { category: "tablet" });
  assert.equal(result.count, 0);
  assert.deepEqual(result.products, []);
});

test("invalid filter arguments are reported as errors, not guesses", () => {
  assert.ok(filterProducts(products, { category: "" }).error);
  assert.ok(filterProducts(products, { category: "laptop", maxPrice: -1 }).error);
  assert.ok(filterProducts(products, { category: "laptop", minRamGB: 0 }).error);
});

test("stock check reports Dell as out of stock and says not to present it as purchasable", () => {
  const result = checkStock(products, "Dell Inspiron");
  assert.equal(result.inStock, false);
  assert.match(result.message, /out of stock/);
});

test("parseRamGb reads the number out of the stored string", () => {
  assert.equal(parseRamGb("16GB"), 16);
  assert.equal(parseRamGb("8 GB"), 8);
  assert.equal(parseRamGb(undefined), null);
});

test("the three store tools return the same facts as the plain functions", async () => {
  const tools = createCatalogTools({ logger: quiet });
  const mac = JSON.parse(await tools.searchProduct.invoke({ productName: "MacBook Air" }));
  assert.equal(mac.product.price, 90000);

  const filtered = JSON.parse(await tools.filterProducts.invoke({ category: "laptop", maxPrice: 60000, minRamGB: 16 }));
  assert.equal(filtered.count, 2);

  const stock = JSON.parse(await tools.checkStock.invoke({ productName: "Dell Inspiron" }));
  assert.equal(stock.inStock, false);
});

test("each store tool logs its own line", async () => {
  const lines = [];
  const tools = createCatalogTools({ logger: { log: (line) => lines.push(line), error() {} } });
  await tools.searchProduct.invoke({ productName: "MacBook Air" });
  await tools.filterProducts.invoke({ category: "laptop", maxPrice: 60000 });
  await tools.checkStock.invoke({ productName: "Dell Inspiron" });
  assert.equal(lines.length, 3);
  assert.match(lines.join("\n"), /search_product productName="MacBook Air"/);
  assert.match(lines.join("\n"), /filter_products category="laptop" maxPrice=60000/);
  assert.match(lines.join("\n"), /check_stock productName="Dell Inspiron"/);
});

test("the system prompt separates store facts from web evidence", () => {
  const prompt = buildSystemPrompt();
  assert.match(prompt, /Store facts .* come only from the store tools/);
  assert.match(prompt, /Never present an out-of-stock product as immediately purchasable/);
  assert.match(prompt, /Include the source links you actually retrieved/);
  assert.match(prompt, /Do not claim an exact like-for-like comparison/);
});

test("valid prompt returns 200 with the final answer only", async () => {
  await withServer(
    () => reply("The ASUS Vivobook costs INR 55,000, has 16GB RAM and is in stock."),
    async ({ server }) => {
      const res = await server.post("/shopping/chat", { prompt: "Laptop under 60000 with 16GB RAM?" });
      assert.equal(res.status, 200);
      assert.deepEqual(Object.keys(res.body), ["response"]);
      assert.match(res.body.response, /55,000/);
    },
  );
});

test("an empty prompt returns 400 with no agent call", async () => {
  await withServer(
    () => reply("x"),
    async ({ server, agent }) => {
      const res = await server.post("/shopping/chat", { prompt: "  " });
      assert.equal(res.status, 400);
      assert.equal(agent.calls.length, 0);
    },
  );
});

test("agent failure returns 502 without leaking the cause", async () => {
  await withServer(
    () => {
      throw new Error("tavily timeout tvly-secret");
    },
    async ({ server }) => {
      const res = await server.post("/shopping/chat", { prompt: "Compare ASUS Vivobook with online prices" });
      assert.equal(res.status, 502);
      assert.ok(!JSON.stringify(res.body).includes("tvly-secret"));
    },
  );
});

test("an empty final answer returns 502", async () => {
  await withServer(
    () => ({ messages: [{ role: "ai", content: "" }] }),
    async ({ server }) => {
      const res = await server.post("/shopping/chat", { prompt: "Price of MacBook Air?" });
      assert.equal(res.status, 502);
    },
  );
});

test("extractFinalText ignores tool output", () => {
  assert.equal(extractFinalText(reply("final").messages), "final");
});

test("the agent constructs with three store tools plus Tavily without a network call", () => {
  const catalogTools = createCatalogTools({ logger: quiet });
  const agent = createShoppingAgent({
    geminiApiKey: "test-key-not-real",
    tavilyApiKey: "test-key-not-real",
    model: "gemini-3.5-flash-lite",
    catalogTools,
  });
  assert.equal(typeof agent.invoke, "function");
});
