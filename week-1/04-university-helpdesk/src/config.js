import "dotenv/config";

export function loadConfig(env = process.env) {
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw new Error("GEMINI_API_KEY is missing. Copy .env.example to .env and set it.");
  }
  return {
    apiKey,
    model: env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    port: Number(env.PORT || 8104),
  };
}
