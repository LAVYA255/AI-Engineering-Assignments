import { ChatGoogle } from "@langchain/google";

export function createLlm({ apiKey, model }) {
  return new ChatGoogle({ model, apiKey, temperature: 0.2, maxOutputTokens: 2000 });
}
