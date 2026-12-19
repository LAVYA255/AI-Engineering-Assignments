import { AppError, assertObjectId } from "../errors.js";

export function createSubmissionService({ reviewer, Rubric, Submission, Review, ownerId }) {
  async function loadRubric(rubricId) {
    assertObjectId(rubricId, "rubric id");
    const rubric = await Rubric.findOne({ _id: rubricId, owner: ownerId });
    if (!rubric) throw new AppError(404, "Rubric not found");
    return rubric;
  }

  async function loadSubmission(submissionId) {
    assertObjectId(submissionId, "submission id");
    const submission = await Submission.findOne({ _id: submissionId, owner: ownerId });
    if (!submission) throw new AppError(404, "Submission not found");
    return submission;
  }

  return {
    async createRubric({ title, criteria, assignmentInstructions }) {
      return Rubric.create({ owner: ownerId, title, criteria, assignmentInstructions });
    },

    async listRubrics() {
      return Rubric.find({ owner: ownerId }).sort({ createdAt: -1 }).limit(50);
    },

    async createSubmission({ rubricId, projectName, summary, codeExcerpt }) {
      const rubric = await loadRubric(rubricId);
      try {
        return await Submission.create({
          owner: ownerId,
          rubricId: rubric._id,
          projectName,
          summary,
          codeExcerpt: codeExcerpt ?? "",
        });
      } catch (error) {
        throw new AppError(500, "Failed to save the submission");
      }
    },

    async listSubmissions() {
      return Submission.find({ owner: ownerId }).sort({ createdAt: -1 }).limit(50);
    },

    /** Generate a draft. Never approves anything, and creates no review on failure. */
    async createDraft(submissionId) {
      const submission = await loadSubmission(submissionId);
      const rubric = await loadRubric(String(submission.rubricId));

      let draftFeedback;
      try {
        draftFeedback = await reviewer.draft({ rubric, submission });
      } catch (error) {
        throw new AppError(502, "Failed to generate the draft review");
      }
      if (!draftFeedback || !draftFeedback.trim()) {
        throw new AppError(502, "AI returned an empty review");
      }

      try {
        return await Review.create({
          owner: ownerId,
          submissionId: submission._id,
          draftFeedback: draftFeedback.trim(),
          status: "draft",
        });
      } catch (error) {
        throw new AppError(500, "Failed to save the draft review");
      }
    },

    /** Explicit human approval. The final text is stored separately. */
    async approve({ reviewId, finalFeedback }) {
      assertObjectId(reviewId, "review id");
      const review = await Review.findOne({ _id: reviewId, owner: ownerId });
      if (!review) throw new AppError(404, "Review not found");
      if (review.status === "approved") {
        throw new AppError(409, "This review is already approved");
      }
      if (typeof finalFeedback !== "string" || !finalFeedback.trim()) {
        throw new AppError(400, "finalFeedback is required");
      }
      if (finalFeedback.length > 20000) {
        throw new AppError(400, "finalFeedback is too long");
      }

      review.finalFeedback = finalFeedback.trim();
      review.status = "approved";
      try {
        await review.save();
        await Submission.updateOne(
          { _id: review.submissionId, owner: ownerId },
          { $set: { status: "reviewed" } },
        );
      } catch (error) {
        throw new AppError(500, "Failed to approve the review");
      }
      return review;
    },

    async listReviews(submissionId) {
      const submission = await loadSubmission(submissionId);
      return Review.find({ owner: ownerId, submissionId: submission._id }).sort({ createdAt: -1 }).limit(50);
    },
  };
}
