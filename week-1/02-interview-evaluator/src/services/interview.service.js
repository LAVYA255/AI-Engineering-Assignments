import { buildEvaluationPrompt, parseFeedback } from "../prompts/interview.prompt.js";

export function createInterviewService({ llm }) {
  if (!llm || typeof llm.invoke !== "function") {
    throw new Error("createInterviewService needs a model with invoke()");
  }

  return {
    async evaluate(input) {
      const prompt = buildEvaluationPrompt(input);
      const text = await llm.invoke(prompt);
      // Defence in depth: an empty completion is a failed call, not a valid
      // evaluation, whichever layer notices it.
      if (!text || !text.trim()) {
        const error = new Error("Provider returned an empty answer");
        error.code = "EMPTY_RESPONSE";
        throw error;
      }
      return { text, feedback: parseFeedback(text) };
    },
  };
}
