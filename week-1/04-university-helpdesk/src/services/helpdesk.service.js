import { extractFinalText } from "./helpdesk.agent.js";

export function createHelpdeskService({ agent }) {
  if (!agent || typeof agent.invoke !== "function") {
    throw new Error("createHelpdeskService needs an agent with invoke()");
  }

  return {
    async answer(prompt) {
      const result = await agent.invoke(prompt);
      const messages = Array.isArray(result?.messages) ? result.messages : [];
      const text = extractFinalText(messages);
      if (!text) {
        const error = new Error("Agent returned no final answer");
        error.code = "EMPTY_RESPONSE";
        throw error;
      }
      return { text };
    },
  };
}
