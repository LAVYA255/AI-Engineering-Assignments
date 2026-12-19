import { loadConfig } from "./config.js";
import { createApp } from "./app.js";
import { createGeminiProvider } from "./services/gemini.provider.js";
import { createSupportService } from "./services/support.service.js";

const config = loadConfig();
const provider = createGeminiProvider({ apiKey: config.apiKey, model: config.model });
const supportService = createSupportService({ provider });

const app = createApp({ supportService });

app.listen(config.port, () => {
  console.log(`Customer support API on http://localhost:${config.port}`);
  console.log(`Model: ${config.model}`);
});
