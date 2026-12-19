import { buildUserPrompt } from "../prompts/career.prompt.js";
import { extractFinalText } from "./career.agent.js";

export function createCareerService({ agent }) {
  if (!agent || typeof agent.invoke !== "function") {
    throw new Error("createCareerService needs an agent with invoke()");
  }

  return {
    async analyze(profile) {
      const prompt = buildUserPrompt(profile);
      const result = await agent.invoke(prompt);
      const messages = Array.isArray(result?.messages) ? result.messages : [];
      const text = extractFinalText(messages);
      if (!text) {
        const error = new Error("Agent returned no final answer");
        error.code = "EMPTY_RESPONSE";
        throw error;
      }
      return { text, messageCount: messages.length };
    },
  };
}
