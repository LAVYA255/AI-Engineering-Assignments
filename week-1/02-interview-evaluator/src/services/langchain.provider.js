import { ChatGoogle } from "@langchain/google";

/**
 * LangChain wraps the provider behind one chat-model interface. The model is
 * created once at startup, not per request.
 */
export function createLangChainProvider({ apiKey, model }) {
  const llm = new ChatGoogle({
    model,
    apiKey,
    temperature: 0.2,
  });

  return {
    async invoke(prompt) {
      const message = await llm.invoke(prompt);
      const text = extractText(message);
      if (!text) {
        const error = new Error("Provider returned an empty answer");
        error.code = "EMPTY_RESPONSE";
        throw error;
      }
      return text;
    },
  };
}

/**
 * An AIMessage is a message object, not a string. Its text can sit in `text`
 * or in a content array of blocks, so both shapes are handled here.
 */
export function extractText(message) {
  if (!message) return "";
  if (typeof message === "string") return message.trim();
  if (typeof message.text === "string" && message.text.trim()) {
    return message.text.trim();
  }
  const content = message.content;
  if (typeof content === "string") return content.trim();
  if (Array.isArray(content)) {
    return content
      .map((block) => {
        if (typeof block === "string") return block;
        if (block && typeof block.text === "string") return block.text;
        return "";
      })
      .join("")
      .trim();
  }
  return "";
}
