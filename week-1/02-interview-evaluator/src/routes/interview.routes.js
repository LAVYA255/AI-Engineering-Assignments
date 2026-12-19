import { Router } from "express";
import { z } from "zod";
import { ALLOWED_DIFFICULTIES } from "../prompts/interview.prompt.js";

const evaluateSchema = z.object({
  topic: z.string().trim().min(1, "topic is required"),
  difficulty: z.enum(ALLOWED_DIFFICULTIES, {
    message: `difficulty must be one of: ${ALLOWED_DIFFICULTIES.join(", ")}`,
  }),
  question: z.string().trim().min(1, "question is required"),
  candidateAnswer: z.string().trim().min(1, "candidateAnswer is required"),
  referenceAnswer: z.string().trim().min(1).optional(),
});

export function createInterviewRouter({ interviewService, logger = console }) {
  const router = Router();

  router.post("/evaluate", async (req, res) => {
    const parsed = evaluateSchema.safeParse(req.body ?? {});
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
      const { text } = await interviewService.evaluate(parsed.data);
      return res.status(200).json({ response: text });
    } catch (error) {
      logger.error("Interview evaluation failed:", error.message);
      return res.status(502).json({ error: "AI service failed. Please retry." });
    }
  });

  return router;
}
