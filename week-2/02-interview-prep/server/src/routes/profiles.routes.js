import { Router } from "express";
import { z } from "zod";

const profileSchema = z.object({
  role: z.string().trim().min(1, "role is required").max(120, "role is too long"),
  experienceLevel: z.enum(["Beginner", "Intermediate", "Advanced"]),
  topics: z
    .array(z.string().trim().min(1, "each topic must be a non-empty string"))
    .min(1, "at least one topic is required"),
});

export function createProfilesRouter({ practiceService, logger = console }) {
  const router = Router();

  router.post("/", async (req, res, next) => {
    const parsed = profileSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid profile",
        details: parsed.error.issues.map((issue) => ({
          field: issue.path.join(".") || "body",
          message: issue.message,
        })),
      });
    }
    try {
      const profile = await practiceService.createProfile(parsed.data);
      return res.status(201).json(profile);
    } catch (error) {
      return next(error);
    }
  });

  router.get("/", async (req, res, next) => {
    try {
      res.json(await practiceService.listProfiles());
    } catch (error) {
      next(error);
    }
  });

  router.get("/:id/reviews", async (req, res, next) => {
    try {
      res.json(await practiceService.listReviews(req.params.id));
    } catch (error) {
      next(error);
    }
  });

  return router;
}
