import { createAgent } from "langchain";
import { ChatGoogle } from "@langchain/google";
import { TavilySearch } from "@langchain/tavily";
import { buildSystemPrompt } from "../prompts/career.prompt.js";

/**
 * Create the search-enabled agent once. The model, the tool and the system
 * prompt are fixed here; per-request data goes in the user message.
 */
export function createCareerAgent({ geminiApiKey, tavilyApiKey, model }) {
  const llm = new ChatGoogle({ model, apiKey: geminiApiKey, temperature: 0.2 });

  const search = new TavilySearch({
    tavilyApiKey,
    maxResults: 5,
    topic: "general",
    searchDepth: "basic",
  });

  const agent = createAgent({
    model: llm,
    tools: [search],
    systemPrompt: buildSystemPrompt(),
  });

  return {
    async invoke(prompt) {
      return agent.invoke({ messages: [{ role: "user", content: prompt }] });
    },
  };
}

/**
 * Pull only the final assistant text out of the message list. Tool calls and
 * tool responses are internal and must not reach the client.
 */
export function extractFinalText(messages = []) {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const message = messages[i];
    const role = typeof message?._getType === "function" ? message._getType() : message?.role ?? message?.type;
    const normalized = String(role ?? "").toLowerCase();
    const isAssistant = normalized === "ai" || normalized === "assistant" || normalized === "aimessage";
    if (isAssistant) {
      const text = messageText(message);
      if (text) return text;
    }
  }
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const text = messageText(messages[i]);
    if (text) return text;
  }
  return "";
}

export function messageText(message) {
  if (!message) return "";
  if (typeof message === "string") return message.trim();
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
  if (typeof message.text === "string") return message.text.trim();
  return "";
}
