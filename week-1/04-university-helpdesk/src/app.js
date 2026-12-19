import express from "express";
import { createHelpdeskRouter } from "./routes/helpdesk.routes.js";

export function createApp({ helpdeskService, logger = console }) {
  const app = express();
  app.use(express.json({ limit: "100kb" }));

  app.get("/health", (req, res) => res.json({ status: "ok" }));
  app.use("/helpdesk", createHelpdeskRouter({ helpdeskService, logger }));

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
