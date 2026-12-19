import mongoose from "mongoose";
import { loadConfig } from "./config.js";
import { createApp } from "./app.js";
import { createLlm } from "./services/llm.service.js";
import { createPlanner } from "./services/planner.service.js";
import StudyGoal from "./models/StudyGoal.js";
import StudyPlan from "./models/StudyPlan.js";

const config = loadConfig();

try {
  await mongoose.connect(config.mongoUri);
  const llm = createLlm({ apiKey: config.geminiApiKey, model: config.model });
  const planner = createPlanner({ llm });
  const app = createApp({
    StudyGoal,
    StudyPlan,
    planner,
    ownerId: new mongoose.Types.ObjectId(config.ownerId),
  });

  app.listen(config.port, () => {
    console.log(`Study plan API on http://localhost:${config.port}`);
    console.log(`Model: ${config.model}`);
  });
} catch (error) {
  console.error("Startup failed:", error.message);
  process.exit(1);
}
