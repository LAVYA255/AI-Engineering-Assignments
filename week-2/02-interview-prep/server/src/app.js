import express from "express";
import cors from "cors";
import { AppError } from "./errors.js";
import { createPracticeService } from "./services/practice.service.js";
import { createProfilesRouter } from "./routes/profiles.routes.js";
import { createPracticeRouter } from "./routes/practice.routes.js";

export function createApp({ models, ai, ownerId, logger = console }) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "200kb" }));

  const practiceService = createPracticeService({ ai, ownerId, ...models });

  app.get("/", (req, res) => res.json({ message: "Interview preparation API is running" }));
  app.use("/api/profiles", createProfilesRouter({ practiceService }));
  app.use("/api/practice", createPracticeRouter({ practiceService }));

  app.use((req, res) => res.status(404).json({ error: "Route not found" }));

  app.use((error, req, res, next) => {
    if (error instanceof AppError) {
      return res.status(error.status).json({ error: error.message });
    }
    if (error?.name === "ValidationError" || error?.name === "CastError") {
      return res.status(400).json({ error: error.message });
    }
    if (error instanceof SyntaxError && "body" in error) {
      return res.status(400).json({ error: "Invalid JSON body" });
    }
    logger.error("Unhandled error:", error.message);
    return res.status(500).json({ error: "Server error" });
  });

  return app;
}
