import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, required: true, immutable: true, index: true },
    rubricId: { type: mongoose.Schema.Types.ObjectId, ref: "Rubric", required: true, index: true },
    projectName: { type: String, required: true, trim: true, maxlength: 160 },
    summary: { type: String, required: true, trim: true, maxlength: 4000 },
    codeExcerpt: { type: String, default: "", maxlength: 20000 },
    status: { type: String, enum: ["pending", "reviewed"], default: "pending" },
  },
  { timestamps: true },
);

export default mongoose.model("Submission", schema);
