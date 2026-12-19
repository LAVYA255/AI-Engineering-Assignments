import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, required: true, immutable: true, index: true },
    role: { type: String, required: true, trim: true, maxlength: 120 },
    experienceLevel: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced"],
      required: true,
    },
    topics: {
      type: [String],
      validate: (value) => value.length > 0 && value.every((topic) => topic.trim().length > 0),
    },
  },
  { timestamps: true },
);

export default mongoose.model("InterviewProfile", schema);
