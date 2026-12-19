import mongoose from "mongoose";

const criterionSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, required: true, trim: true, maxlength: 600 },
});

const schema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, required: true, immutable: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    criteria: {
      type: [criterionSchema],
      validate: (value) => value.length > 0,
    },
    assignmentInstructions: { type: String, required: true, trim: true, maxlength: 4000 },
  },
  { timestamps: true },
);

export default mongoose.model("Rubric", schema);
