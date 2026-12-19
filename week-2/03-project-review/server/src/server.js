import mongoose from "mongoose";
import { loadConfig } from "./config.js";
import { createApp } from "./app.js";
import { createLlm } from "./services/llm.service.js";
import { createReviewer } from "./services/reviewer.service.js";
import Rubric from "./models/Rubric.js";
import Submission from "./models/Submission.js";
import Review from "./models/Review.js";

const config = loadConfig();

try {
  await mongoose.connect(config.mongoUri);
  const llm = createLlm({ apiKey: config.geminiApiKey, model: config.model });
  const reviewer = createReviewer({ llm });
  const app = createApp({
    models: { Rubric, Submission, Review },
    reviewer,
    ownerId: new mongoose.Types.ObjectId(config.ownerId),
  });

  app.listen(config.port, () => {
    console.log(`Project review API on http://localhost:${config.port}`);
    console.log(`Model: ${config.model}`);
  });
} catch (error) {
  console.error("Startup failed:", error.message);
  process.exit(1);
}
