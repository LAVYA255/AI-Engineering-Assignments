import { Router } from "express";
import { z } from "zod";

const goalSchema = z.object({
  subject: z.string().trim().min(1, "subject is required").max(120, "subject is too long"),
  topics: z
    .array(z.string().trim().min(1, "each topic must be a non-empty string"))
    .min(1, "at least one topic is required"),
  deadline: z.coerce.date({ message: "deadline must be a valid date" }),
  hoursPerDay: z.coerce.number().min(0.5, "hoursPerDay must be at least 0.5").max(24, "hoursPerDay must be at most 24"),
  proficiency: z.enum(["Beginner", "Intermediate", "Advanced"]).default("Beginner"),
});

export function createGoalsRouter({ StudyGoal, ownerId }) {
  const router = Router();

  router.get("/", async (req, res, next) => {
    try {
      const goals = await StudyGoal.find({ owner: ownerId }).sort({ createdAt: -1 }).limit(50);
      res.json(goals);
    } catch (error) {
      next(error);
    }
  });

  router.post("/", async (req, res, next) => {
    const parsed = goalSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid goal",
        details: parsed.error.issues.map((issue) => ({
          field: issue.path.join(".") || "body",
          message: issue.message,
        })),
      });
    }
    try {
      const goal = await StudyGoal.create({ ...parsed.data, owner: ownerId });
      return res.status(201).json(goal);
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
