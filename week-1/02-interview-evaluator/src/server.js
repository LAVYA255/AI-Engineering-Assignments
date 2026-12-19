import { loadConfig } from "./config.js";
import { createApp } from "./app.js";
import { createLangChainProvider } from "./services/langchain.provider.js";
import { createInterviewService } from "./services/interview.service.js";

const config = loadConfig();
const llm = createLangChainProvider({ apiKey: config.apiKey, model: config.model });
const interviewService = createInterviewService({ llm });
const app = createApp({ interviewService });

app.listen(config.port, () => {
  console.log(`Interview evaluator on http://localhost:${config.port}`);
  console.log(`Model: ${config.model}`);
});
