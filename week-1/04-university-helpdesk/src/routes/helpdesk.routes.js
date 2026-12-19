import { Router } from "express";
import { z } from "zod";

const chatSchema = z.object({
  prompt: z.string().trim().min(1, "prompt is required").max(2000, "prompt is too long"),
});

export function createHelpdeskRouter({ helpdeskService, logger = console }) {
  const router = Router();

  router.post("/chat", async (req, res) => {
    const parsed = chatSchema.safeParse(req.body ?? {});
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
      const { text } = await helpdeskService.answer(parsed.data.prompt);
      return res.status(200).json({ response: text });
    } catch (error) {
      logger.error("Helpdesk answer failed:", error.message);
      return res.status(502).json({ error: "AI service failed. Please retry." });
    }
  });

  return router;
}
