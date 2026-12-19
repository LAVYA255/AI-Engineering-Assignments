import { Router } from "express";
import { z } from "zod";
import { ALLOWED_EXPERIENCE_LEVELS } from "../prompts/career.prompt.js";

const analyzeSchema = z.object({
  targetRole: z.string().trim().min(1, "targetRole is required"),
  currentSkills: z
    .array(z.string().trim().min(1, "each skill must be a non-empty string"))
    .default([]),
  experienceLevel: z.enum(ALLOWED_EXPERIENCE_LEVELS, {
    message: `experienceLevel must be one of: ${ALLOWED_EXPERIENCE_LEVELS.join(", ")}`,
  }),
  location: z.string().trim().min(1, "location is required"),
  weeksAvailable: z.number().int().min(1).max(52).optional(),
});

export function createCareerRouter({ careerService, logger = console }) {
  const router = Router();

  router.post("/analyze", async (req, res) => {
    const parsed = analyzeSchema.safeParse(req.body ?? {});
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
      const { text } = await careerService.analyze(parsed.data);
      return res.status(200).json({ response: text });
    } catch (error) {
      logger.error("Career analysis failed:", error.message);
      return res.status(502).json({ error: "AI service failed. Please retry." });
    }
  });

  return router;
}
