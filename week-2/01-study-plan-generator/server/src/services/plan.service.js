export class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "AppError";
    this.status = status;
  }
}

const OBJECT_ID = /^[a-f0-9]{24}$/i;
const MAX_PLAN_CHARS = 50000;

export function isObjectId(value) {
  return typeof value === "string" && OBJECT_ID.test(value);
}

/** Both dates at UTC midnight, so the count does not depend on server timezone. */
export function utcMidnight(value) {
  const date = new Date(value);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

/**
 * Inclusive calendar days between today and the deadline, plus the hour budget.
 * Rejects a past deadline and a plan longer than 30 days before any model call.
 */
export function calculatePlanWindow(deadline, hoursPerDay, now = new Date()) {
  const today = utcMidnight(now);
  const due = utcMidnight(deadline);
  if (Number.isNaN(due.getTime())) {
    throw new AppError(400, "deadline is not a valid date");
  }
  const days = Math.round((due - today) / 86400000) + 1;
  if (days <= 0) throw new AppError(400, "Study goal deadline has already passed");
  if (days > 30) throw new AppError(400, "AI plans currently support up to 30 days");
  return { days, availableHours: Math.round(days * hoursPerDay * 100) / 100 };
}

export function createPlanService({ planner, StudyGoal, StudyPlan, ownerId }) {
  async function loadGoal(goalId) {
    if (!isObjectId(goalId)) throw new AppError(400, "A valid goal ID is required");
    const goal = await StudyGoal.findOne({ _id: goalId, owner: ownerId });
    if (!goal) throw new AppError(404, "Study goal not found");
    return goal;
  }

  return {
    /** Build a plan for review. Never writes to the database. */
    async preview({ goalId }) {
      const goal = await loadGoal(goalId);
      const { days, availableHours } = calculatePlanWindow(goal.deadline, goal.hoursPerDay);

      let generatedPlan;
      try {
        generatedPlan = await planner.generateStudyPlan(goal, days);
      } catch (error) {
        if (error instanceof AppError) throw error;
        throw new AppError(502, "Failed to generate study plan");
      }
      if (!generatedPlan || !generatedPlan.trim()) {
        throw new AppError(502, "AI returned an empty study plan");
      }

      return {
        goalId: String(goal._id),
        days,
        availableHours,
        goalVersion: goal.updatedAt.toISOString(),
        generatedPlan: generatedPlan.trim(),
      };
    },

    /** Save the approved draft. Does not call the model again. */
    async confirm({ goalId, goalVersion, generatedPlan }) {
      const goal = await loadGoal(goalId);

      if (typeof generatedPlan !== "string" || !generatedPlan.trim()) {
        throw new AppError(400, "A non-empty generatedPlan is required");
      }
      if (generatedPlan.length > MAX_PLAN_CHARS) {
        throw new AppError(400, `generatedPlan must be ${MAX_PLAN_CHARS} characters or fewer`);
      }
      if (typeof goalVersion !== "string" || !goalVersion.trim()) {
        throw new AppError(400, "goalVersion is required");
      }
      const version = new Date(goalVersion);
      if (Number.isNaN(version.getTime())) {
        throw new AppError(400, "goalVersion must be an ISO timestamp");
      }
      if (goal.updatedAt.toISOString() !== version.toISOString()) {
        throw new AppError(409, "The goal changed since this preview. Generate a new preview.");
      }

      // The goal could have aged past its deadline between preview and confirm.
      calculatePlanWindow(goal.deadline, goal.hoursPerDay);

      try {
        return await StudyPlan.create({
          owner: ownerId,
          goalId: goal._id,
          title: `AI Study Plan: ${goal.subject}`.slice(0, 120),
          generatedPlan: generatedPlan.trim(),
          source: "ai",
          tasks: [],
        });
      } catch (error) {
        throw new AppError(500, "Failed to save study plan");
      }
    },

    async list({ goalId }) {
      const filter = { owner: ownerId };
      if (goalId !== undefined) {
        if (!isObjectId(goalId)) throw new AppError(400, "A valid goal ID is required");
        filter.goalId = goalId;
      }
      return StudyPlan.find(filter).sort({ createdAt: -1 }).limit(50);
    },
  };
}
