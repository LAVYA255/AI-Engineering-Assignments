import { AppError, assertObjectId } from "../errors.js";

export function createPracticeService({ ai, InterviewProfile, PracticeSet, AnswerReview, ownerId }) {
  async function loadProfile(profileId) {
    assertObjectId(profileId, "profile id");
    const profile = await InterviewProfile.findOne({ _id: profileId, owner: ownerId });
    if (!profile) throw new AppError(404, "Interview profile not found");
    return profile;
  }

  return {
    async createProfile({ role, experienceLevel, topics }) {
      return InterviewProfile.create({ owner: ownerId, role, experienceLevel, topics });
    },

    async listProfiles() {
      return InterviewProfile.find({ owner: ownerId }).sort({ createdAt: -1 }).limit(50);
    },

    async generate({ profileId, questionCount }) {
      const profile = await loadProfile(profileId);

      let questionsText;
      try {
        questionsText = await ai.generateQuestions(profile, questionCount);
      } catch (error) {
        throw new AppError(502, "Failed to generate questions");
      }
      if (!questionsText || !questionsText.trim()) {
        throw new AppError(502, "AI returned no questions");
      }

      try {
        return await PracticeSet.create({
          owner: ownerId,
          profileId: profile._id,
          questionsText: questionsText.trim(),
        });
      } catch (error) {
        throw new AppError(500, "Failed to save the practice set");
      }
    },

    async review({ profileId, question, answer }) {
      const profile = await loadProfile(profileId);

      let feedback;
      try {
        feedback = await ai.evaluateAnswer({ profile, question, answer });
      } catch (error) {
        throw new AppError(502, "Failed to evaluate the answer");
      }
      if (!feedback || !feedback.trim()) {
        throw new AppError(502, "AI returned no feedback");
      }

      try {
        return await AnswerReview.create({
          owner: ownerId,
          profileId: profile._id,
          question: question.trim(),
          answer: answer.trim(),
          feedback: feedback.trim(),
        });
      } catch (error) {
        throw new AppError(500, "Failed to save the review");
      }
    },

    async listReviews(profileId) {
      const profile = await loadProfile(profileId);
      return AnswerReview.find({ owner: ownerId, profileId: profile._id }).sort({ createdAt: -1 }).limit(100);
    },
  };
}
