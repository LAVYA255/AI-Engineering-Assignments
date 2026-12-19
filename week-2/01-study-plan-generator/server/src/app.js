import express from "express";
import cors from "cors";
import { AppError, createPlanService } from "./services/plan.service.js";
import { createGoalsRouter } from "./routes/goals.routes.js";
import { createPlansRouter } from "./routes/plans.routes.js";

/**
 * Build the API from its dependencies so tests can pass an in-memory database
 * and a fake planner.
 */
export function createApp({ StudyGoal, StudyPlan, planner, ownerId, logger = console }) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "200kb" }));

  const planService = createPlanService({ planner, StudyGoal, StudyPlan, ownerId });

  app.get("/", (req, res) => res.json({ message: "StudyPilot plan API is running" }));
  app.use("/api/goals", createGoalsRouter({ StudyGoal, ownerId }));
  app.use("/api/plans", createPlansRouter({ planService }));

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
