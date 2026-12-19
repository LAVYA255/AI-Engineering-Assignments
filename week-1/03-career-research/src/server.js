import { loadConfig } from "./config.js";
import { createApp } from "./app.js";
import { createCareerAgent } from "./services/career.agent.js";
import { createCareerService } from "./services/career.service.js";

const config = loadConfig();
const agent = createCareerAgent({
  geminiApiKey: config.geminiApiKey,
  tavilyApiKey: config.tavilyApiKey,
  model: config.model,
});
const careerService = createCareerService({ agent });
const app = createApp({ careerService });

app.listen(config.port, () => {
  console.log(`Career research API on http://localhost:${config.port}`);
  console.log(`Model: ${config.model} (Tavily search enabled)`);
});
