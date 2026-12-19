import { Router } from "express";
import { z } from "zod";

const approveSchema = z.object({
  finalFeedback: z.string().min(1, "finalFeedback is required").max(20000, "finalFeedback is too long"),
});

export function createReviewsRouter({ service }) {
  const router = Router();

  router.patch("/:id/approve", async (req, res, next) => {
    const parsed = approveSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid approval",
        details: parsed.error.issues.map((issue) => ({
          field: issue.path.join(".") || "body",
          message: issue.message,
        })),
      });
    }
    try {
      return res
        .status(200)
        .json(await service.approve({ reviewId: req.params.id, finalFeedback: parsed.data.finalFeedback }));
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
