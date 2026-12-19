import express from "express";
import cors from "cors";
import { AppError } from "./errors.js";
import { createSubmissionService } from "./services/submission.service.js";
import { createRubricsRouter } from "./routes/rubrics.routes.js";
import { createSubmissionsRouter } from "./routes/submissions.routes.js";
import { createReviewsRouter } from "./routes/reviews.routes.js";

export function createApp({ models, reviewer, ownerId, logger = console }) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "300kb" }));

  const service = createSubmissionService({ reviewer, ownerId, ...models });

  app.get("/", (req, res) => res.json({ message: "Project review API is running" }));
  app.use("/api/rubrics", createRubricsRouter({ service }));
  app.use("/api/submissions", createSubmissionsRouter({ service }));
  app.use("/api/reviews", createReviewsRouter({ service }));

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
