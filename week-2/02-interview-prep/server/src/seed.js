import mongoose from "mongoose";
import { loadConfig } from "./config.js";
import InterviewProfile from "./models/InterviewProfile.js";

const config = loadConfig();
await mongoose.connect(config.mongoUri);
const ownerId = new mongoose.Types.ObjectId(config.ownerId);

const profiles = [
  { role: "Frontend Developer", experienceLevel: "Intermediate", topics: ["JavaScript", "React", "Browser APIs"] },
  { role: "Backend Developer", experienceLevel: "Beginner", topics: ["Node.js", "Express", "MongoDB"] },
];

for (const profile of profiles) {
  await InterviewProfile.create({ ...profile, owner: ownerId });
  console.log("Seeded", profile.role);
}

await mongoose.disconnect();
