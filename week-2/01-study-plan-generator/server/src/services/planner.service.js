import { STUDY_PLANNER_SYSTEM_PROMPT, buildStudyPlannerPrompt } from "../prompts/GoalPrompt.js";

/**
 * Same steps as the class planner service: build the dynamic prompt, send a
 * system + user message, invoke, extract text, reject an empty answer.
 */
export function createPlanner({ llm }) {
  if (!llm || typeof llm.invoke !== "function") {
    throw new Error("createPlanner needs a model with invoke()");
  }

  return {
    async generateStudyPlan(goal, days) {
      const messages = [
        { role: "system", content: STUDY_PLANNER_SYSTEM_PROMPT },
        { role: "user", content: buildStudyPlannerPrompt(goal, days) },
      ];

      const result = await llm.invoke(messages);
      const generatedPlan = (result?.text ?? "").trim();

      if (!generatedPlan) {
        throw new Error("AI returned an empty study plan");
      }

      return generatedPlan;
    },
  };
}
