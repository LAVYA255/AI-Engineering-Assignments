import { Router } from "express";
import { z } from "zod";

const submissionSchema = z.object({
  rubricId: z.string().trim().min(1, "rubricId is required"),
  projectName: z.string().trim().min(1, "projectName is required").max(160, "projectName is too long"),
  summary: z.string().trim().min(1, "summary is required").max(4000, "summary is too long"),
  codeExcerpt: z.string().max(20000, "codeExcerpt is too long").optional(),
});

export function createSubmissionsRouter({ service }) {
  const router = Router();

  router.post("/", async (req, res, next) => {
    const parsed = submissionSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid submission",
        details: parsed.error.issues.map((issue) => ({
          field: issue.path.join(".") || "body",
          message: issue.message,
        })),
      });
    }
    try {
      return res.status(201).json(await service.createSubmission(parsed.data));
    } catch (error) {
      return next(error);
    }
  });

  router.get("/", async (req, res, next) => {
    try {
      res.json(await service.listSubmissions());
    } catch (error) {
      next(error);
    }
  });

  router.post("/:id/reviews", async (req, res, next) => {
    try {
      return res.status(201).json(await service.createDraft(req.params.id));
    } catch (error) {
      return next(error);
    }
  });

  router.get("/:id/reviews", async (req, res, next) => {
    try {
      res.json(await service.listReviews(req.params.id));
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
