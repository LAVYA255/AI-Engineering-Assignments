import { ChatGoogle } from "@langchain/google";

/**
 * The class app exported a module-level `llm` built from process.env at import
 * time. Here it is a factory so the app can be constructed (and tested) without
 * a key. The model, temperature and output budget are the class values.
 */
export function createLlm({ apiKey, model }) {
  return new ChatGoogle({
    model,
    apiKey,
    temperature: 0.2,
    maxOutputTokens: 5000,
  });
}
