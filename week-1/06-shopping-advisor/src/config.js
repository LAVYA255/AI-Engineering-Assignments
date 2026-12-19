import "dotenv/config";

export function loadConfig(env = process.env) {
  const geminiApiKey = env.GEMINI_API_KEY;
  const tavilyApiKey = env.TAVILY_API_KEY;
  const missing = [];
  if (!geminiApiKey || !geminiApiKey.trim()) missing.push("GEMINI_API_KEY");
  if (!tavilyApiKey || !tavilyApiKey.trim()) missing.push("TAVILY_API_KEY");
  if (missing.length) {
    throw new Error(`Missing environment variables: ${missing.join(", ")}. Copy .env.example to .env and set them.`);
  }
  return {
    geminiApiKey,
    tavilyApiKey,
    model: env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    port: Number(env.PORT || 8106),
  };
}
