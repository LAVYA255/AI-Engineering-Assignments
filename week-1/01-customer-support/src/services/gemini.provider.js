import { GoogleGenAI } from "@google/genai";

/**
 * One reusable Gemini client for the whole process. Constructing it per
 * request would rebuild the SDK client on every call.
 */
export function createGeminiProvider({ apiKey, model }) {
  const ai = new GoogleGenAI({ apiKey });

  return {
    async generate(prompt) {
      const result = await ai.models.generateContent({
        model,
        contents: prompt,
      });
      const text = (result.text ?? "").trim();
      if (!text) {
        const error = new Error("Provider returned an empty answer");
        error.code = "EMPTY_RESPONSE";
        throw error;
      }
      return text;
    },
  };
}
