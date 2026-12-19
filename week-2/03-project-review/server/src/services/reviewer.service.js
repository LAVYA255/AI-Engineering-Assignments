import { REVIEWER_SYSTEM_PROMPT, buildReviewPrompt } from "../prompts/review.prompt.js";

export function createReviewer({ llm }) {
  if (!llm || typeof llm.invoke !== "function") {
    throw new Error("createReviewer needs a model with invoke()");
  }

  return {
    async draft({ rubric, submission }) {
      const result = await llm.invoke([
        { role: "system", content: REVIEWER_SYSTEM_PROMPT },
        { role: "user", content: buildReviewPrompt({ rubric, submission }) },
      ]);
      const text = (result?.text ?? "").trim();
      if (!text) {
        const error = new Error("AI returned an empty review");
        error.code = "EMPTY_RESPONSE";
        throw error;
      }
      return text;
    },
  };
}
