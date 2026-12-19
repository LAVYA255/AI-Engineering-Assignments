import mongoose from "mongoose";
import { loadConfig } from "./config.js";
import StudyGoal from "./models/StudyGoal.js";

const config = loadConfig();
await mongoose.connect(config.mongoUri);

const ownerId = new mongoose.Types.ObjectId(config.ownerId);
const deadline = new Date();
deadline.setUTCDate(deadline.getUTCDate() + 4);
deadline.setUTCHours(0, 0, 0, 0);

const goal = await StudyGoal.create({
  owner: ownerId,
  subject: "React",
  topics: ["Hooks", "Routing", "Redux"],
  deadline,
  hoursPerDay: 1.5,
  proficiency: "Beginner",
});

console.log("Seeded goal", goal._id.toString(), "deadline", deadline.toISOString().slice(0, 10));
await mongoose.disconnect();
