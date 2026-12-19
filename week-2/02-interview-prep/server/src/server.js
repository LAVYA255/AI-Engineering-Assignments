import mongoose from "mongoose";
import { loadConfig } from "./config.js";
import { createApp } from "./app.js";
import { createLlm } from "./services/llm.service.js";
import { createAiService } from "./services/ai.service.js";
import InterviewProfile from "./models/InterviewProfile.js";
import PracticeSet from "./models/PracticeSet.js";
import AnswerReview from "./models/AnswerReview.js";

const config = loadConfig();

try {
  await mongoose.connect(config.mongoUri);
  const llm = createLlm({ apiKey: config.geminiApiKey, model: config.model });
  const ai = createAiService({ llm });
  const app = createApp({
    models: { InterviewProfile, PracticeSet, AnswerReview },
    ai,
    ownerId: new mongoose.Types.ObjectId(config.ownerId),
  });

  app.listen(config.port, () => {
    console.log(`Interview prep API on http://localhost:${config.port}`);
    console.log(`Model: ${config.model}`);
  });
} catch (error) {
  console.error("Startup failed:", error.message);
  process.exit(1);
}
