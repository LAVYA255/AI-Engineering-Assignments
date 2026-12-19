import { Router } from "express";
import { z } from "zod";

const generateSchema = z.object({
  profileId: z.string().trim().min(1, "profileId is required"),
  questionCount: z.coerce
    .number()
    .int("questionCount must be a whole number")
    .min(1, "questionCount must be at least 1")
    .max(10, "questionCount must be at most 10"),
});

const reviewSchema = z.object({
  profileId: z.string().trim().min(1, "profileId is required"),
  question: z.string().trim().min(1, "question is required").max(2000, "question is too long"),
  answer: z.string().trim().min(1, "answer is required").max(10000, "answer is too long"),
});

export function createPracticeRouter({ practiceService }) {
  const router = Router();

  router.post("/generate", async (req, res, next) => {
    const parsed = generateSchema.safeParse(req.body ?? {});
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
      const set = await practiceService.generate(parsed.data);
      return res.status(201).json(set);
    } catch (error) {
      return next(error);
    }
  });

  router.post("/review", async (req, res, next) => {
    const parsed = reviewSchema.safeParse(req.body ?? {});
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
      const review = await practiceService.review(parsed.data);
      return res.status(201).json(review);
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
