import { Router } from "express";

export function createPlansRouter({ planService }) {
  const router = Router();

  router.post("/preview", async (req, res, next) => {
    try {
      const preview = await planService.preview(req.body ?? {});
      res.status(200).json(preview);
    } catch (error) {
      next(error);
    }
  });

  router.post("/confirm", async (req, res, next) => {
    try {
      const plan = await planService.confirm(req.body ?? {});
      res.status(201).json(plan);
    } catch (error) {
      next(error);
    }
  });

  router.get("/", async (req, res, next) => {
    try {
      const plans = await planService.list({ goalId: req.query.goalId });
      res.json(plans);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
