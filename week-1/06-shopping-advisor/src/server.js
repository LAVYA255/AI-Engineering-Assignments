import { loadConfig } from "./config.js";
import { createApp } from "./app.js";
import { createCatalogTools } from "./tools/catalog.tools.js";
import { createShoppingAgent } from "./services/shopping.agent.js";
import { createShoppingService } from "./services/shopping.service.js";

const config = loadConfig();
const catalogTools = createCatalogTools({ logger: console });
const agent = createShoppingAgent({
  geminiApiKey: config.geminiApiKey,
  tavilyApiKey: config.tavilyApiKey,
  model: config.model,
  catalogTools,
});
const shoppingService = createShoppingService({ agent });
const app = createApp({ shoppingService });

app.listen(config.port, () => {
  console.log(`Shopping advisor on http://localhost:${config.port}`);
  console.log(`Model: ${config.model} (3 store tools + Tavily)`);
});
