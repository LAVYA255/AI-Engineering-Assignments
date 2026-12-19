import mongoose from "mongoose";
import { loadConfig } from "./config.js";
import Rubric from "./models/Rubric.js";
import Submission from "./models/Submission.js";

const config = loadConfig();
await mongoose.connect(config.mongoUri);
const ownerId = new mongoose.Types.ObjectId(config.ownerId);

const rubric = await Rubric.create({
  owner: ownerId,
  title: "Week 1 backend assignment",
  assignmentInstructions: "Build a small Express API that calls a model through a service layer, with validation and error handling.",
  criteria: [
    { name: "Functionality", description: "The endpoint works end to end and returns the documented shape." },
    { name: "Validation", description: "Invalid input is rejected before the model call with a 4xx." },
    { name: "Error handling", description: "Provider failures return a clean 502 and leak nothing." },
    { name: "Code organization", description: "Routes, services and prompts are separated." },
  ],
});

await Submission.create({
  owner: ownerId,
  rubricId: rubric._id,
  projectName: "Customer Support API",
  summary: "Express app with a Gemini-backed support reply endpoint, zod validation and a service layer.",
  codeExcerpt: "router.post('/reply', async (req, res) => { /* ... */ });",
});

console.log("Seeded rubric", rubric._id.toString());
await mongoose.disconnect();
