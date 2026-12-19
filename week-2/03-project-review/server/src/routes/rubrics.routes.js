import { Router } from "express";
import { z } from "zod";

const rubricSchema = z.object({
  title: z.string().trim().min(1, "title is required").max(120, "title is too long"),
  criteria: z
    .array(
      z.object({
        name: z.string().trim().min(1, "criterion name is required").max(120, "criterion name is too long"),
        description: z.string().trim().min(1, "criterion description is required").max(600, "criterion description is too long"),
      }),
    )
    .min(1, "at least one criterion is required"),
  assignmentInstructions: z
    .string()
    .trim()
    .min(1, "assignmentInstructions are required")
    .max(4000, "assignmentInstructions are too long"),
});

export function createRubricsRouter({ service }) {
  const router = Router();

  router.post("/", async (req, res, next) => {
    const parsed = rubricSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid rubric",
        details: parsed.error.issues.map((issue) => ({
          field: issue.path.join(".") || "body",
          message: issue.message,
        })),
      });
    }
    try {
      return res.status(201).json(await service.createRubric(parsed.data));
    } catch (error) {
      return next(error);
    }
  });

  router.get("/", async (req, res, next) => {
    try {
      res.json(await service.listRubrics());
    } catch (error) {
      next(error);
    }
  });

  return router;
}
