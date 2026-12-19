import { buildSupportPrompt } from "../prompts/support.prompt.js";

/**
 * Service layer: the route never talks to the provider directly. Everything
 * about how a support reply is produced lives here, so a second provider or a
 * prompt change does not touch HTTP code.
 */
export function createSupportService({ provider }) {
  if (!provider || typeof provider.generate !== "function") {
    throw new Error("createSupportService needs a provider with generate()");
  }

  return {
    async generateReply({ customerName, complaint, tone }) {
      const prompt = buildSupportPrompt({ customerName, complaint, tone });
      return provider.generate(prompt);
    },
  };
}
