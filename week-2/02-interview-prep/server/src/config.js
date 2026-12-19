import "dotenv/config";

export function loadConfig(env = process.env) {
  const missing = [];
  if (!env.GEMINI_API_KEY || !env.GEMINI_API_KEY.trim()) missing.push("GEMINI_API_KEY");
  if (!env.MONGODB_URI || !env.MONGODB_URI.trim()) missing.push("MONGODB_URI");
  if (missing.length) {
    throw new Error(`Missing environment variables: ${missing.join(", ")}. Copy .env.example to .env and set them.`);
  }
  return {
    geminiApiKey: env.GEMINI_API_KEY,
    model: env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    mongoUri: env.MONGODB_URI,
    port: Number(env.PORT || 8202),
    ownerId: env.DEMO_OWNER_ID || "66f1c2b3a4d5e6f7a8b9c0d1",
  };
}
