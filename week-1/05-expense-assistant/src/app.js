import express from "express";
import { createExpenseRouter } from "./routes/expense.routes.js";

export function createApp({ expenseService, logger = console }) {
  const app = express();
  app.use(express.json({ limit: "100kb" }));

  app.get("/health", (req, res) => res.json({ status: "ok" }));
  app.use("/expenses", createExpenseRouter({ expenseService, logger }));

  app.use((req, res) => res.status(404).json({ error: "Not found" }));
  app.use((error, req, res, next) => {
    if (error instanceof SyntaxError && "body" in error) {
      return res.status(400).json({ error: "Invalid JSON body" });
    }
    logger.error("Unhandled error:", error.message);
    return res.status(500).json({ error: "Internal server error" });
  });

  return app;
}
