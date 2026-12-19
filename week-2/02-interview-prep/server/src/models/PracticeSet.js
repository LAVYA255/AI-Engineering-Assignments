import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, required: true, immutable: true, index: true },
    profileId: { type: mongoose.Schema.Types.ObjectId, ref: "InterviewProfile", required: true, index: true },
    questionsText: { type: String, required: true, maxlength: 20000 },
  },
  { timestamps: true },
);

export default mongoose.model("PracticeSet", schema);
