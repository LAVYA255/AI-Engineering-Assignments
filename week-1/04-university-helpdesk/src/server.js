import { loadConfig } from "./config.js";
import { createApp } from "./app.js";
import { createUniversityTool } from "./tools/university.tool.js";
import { createHelpdeskAgent } from "./services/helpdesk.agent.js";
import { createHelpdeskService } from "./services/helpdesk.service.js";

const config = loadConfig();
const universityTool = createUniversityTool({ logger: console });
const agent = createHelpdeskAgent({ apiKey: config.apiKey, model: config.model, universityTool });
const helpdeskService = createHelpdeskService({ agent });
const app = createApp({ helpdeskService });

app.listen(config.port, () => {
  console.log(`University helpdesk on http://localhost:${config.port}`);
  console.log(`Model: ${config.model} (custom tool: get_university_information)`);
});
