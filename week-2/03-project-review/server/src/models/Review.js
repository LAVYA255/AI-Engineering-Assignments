import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, required: true, immutable: true, index: true },
    submissionId: { type: mongoose.Schema.Types.ObjectId, ref: "Submission", required: true, index: true },
    draftFeedback: { type: String, required: true, maxlength: 20000 },
    finalFeedback: { type: String, default: null, maxlength: 20000 },
    status: { type: String, enum: ["draft", "approved"], default: "draft" },
  },
  { timestamps: true },
);

export default mongoose.model("Review", schema);
