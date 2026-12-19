import { Router } from "express";
import { z } from "zod";
import { ALLOWED_TONES } from "../prompts/support.prompt.js";

const supportRequestSchema = z.object({
  customerName: z.string().trim().min(1, "customerName is required"),
  complaint: z.string().trim().min(1, "complaint is required"),
  tone: z.enum(ALLOWED_TONES, {
    message: `tone must be one of: ${ALLOWED_TONES.join(", ")}`,
  }),
});

export function createSupportRouter({ supportService, logger = console }) {
  const router = Router();

  router.post("/reply", async (req, res) => {
    const parsed = supportRequestSchema.safeParse(req.body ?? {});

    // Validation happens before the paid model call, never after.
    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid request",
        details: parsed.error.issues.map((issue) => ({
          field: issue.path.join(".") || "body",
          message: issue.message,
        })),
      });
    }

    try {
      const reply = await supportService.generateReply(parsed.data);
      return res.status(200).json({ response: reply });
    } catch (error) {
      // Provider failures are logged for us, never returned to the client.
      logger.error("Support reply generation failed:", error.message);
      return res.status(502).json({ error: "AI service failed. Please retry." });
    }
  });

  return router;
}
