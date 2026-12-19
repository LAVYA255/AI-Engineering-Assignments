import {
  INTERVIEWER_SYSTEM_PROMPT,
  EVALUATOR_SYSTEM_PROMPT,
  buildQuestionPrompt,
  buildEvaluationPrompt,
} from "../prompts/interview.prompts.js";

/**
 * Two separate prompts and two separate calls: the interviewer and the
 * evaluator are different jobs, so they are different system prompts.
 */
export function createAiService({ llm }) {
  if (!llm || typeof llm.invoke !== "function") {
    throw new Error("createAiService needs a model with invoke()");
  }

  async function invoke(systemPrompt, userPrompt) {
    const result = await llm.invoke([
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ]);
    const text = (result?.text ?? "").trim();
    if (!text) {
      const error = new Error("AI returned an empty response");
      error.code = "EMPTY_RESPONSE";
      throw error;
    }
    return text;
  }

  return {
    generateQuestions: (profile, questionCount) =>
      invoke(INTERVIEWER_SYSTEM_PROMPT, buildQuestionPrompt(profile, questionCount)),
    evaluateAnswer: (payload) => invoke(EVALUATOR_SYSTEM_PROMPT, buildEvaluationPrompt(payload)),
  };
}
