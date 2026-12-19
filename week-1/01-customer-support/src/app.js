import express from "express";
import { createSupportRouter } from "./routes/support.routes.js";

/**
 * Build the Express app from its dependencies. Tests pass a fake service;
 * server.js passes the real Gemini-backed one.
 */
export function createApp({ supportService, logger = console }) {
  const app = express();
  app.use(express.json({ limit: "100kb" }));

  app.get("/health", (req, res) => res.json({ status: "ok" }));
  app.use("/support", createSupportRouter({ supportService, logger }));

  app.use((req, res) => res.status(404).json({ error: "Not found" }));

  // Malformed JSON is a client error, not a server error.
  app.use((error, req, res, next) => {
    if (error instanceof SyntaxError && "body" in error) {
      return res.status(400).json({ error: "Invalid JSON body" });
    }
    logger.error("Unhandled error:", error.message);
    return res.status(500).json({ error: "Internal server error" });
  });

  return app;
}
