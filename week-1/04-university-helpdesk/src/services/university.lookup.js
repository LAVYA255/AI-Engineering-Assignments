import { universityInformation } from "../data/university.data.js";

/**
 * Natural language rarely matches the stored topic exactly, so a small alias
 * map bridges common paraphrases before the exact match is tried.
 */
const ALIASES = {
  attendance: ["attendance", "attend", "present", "absent", "75%"],
  examination: ["examination", "exam", "exams", "test", "tests"],
  fees: ["fees", "fee", "payment", "pay", "tuition", "semester fee"],
  library: ["library", "books", "reading room"],
  assignments: ["assignment", "assignments", "submission", "submit", "late"],
  scholarship: ["scholarship", "merit", "cgpa", "financial aid"],
};

export function normalizeTopic(topic) {
  return String(topic ?? "").toLowerCase().trim().replace(/\s+/g, " ");
}

/**
 * Deterministic lookup. Same input, same output, no model involved.
 * Returns { found: true, topic, information } or { found: false, message }.
 */
export function getUniversityInformation(topic) {
  const normalized = normalizeTopic(topic);

  if (!normalized) {
    return { found: false, topic: "", message: "No topic was provided." };
  }

  const exact = universityInformation.find((entry) => entry.topic === normalized);
  if (exact) {
    return { found: true, topic: exact.topic, information: exact.information };
  }

  for (const [canonical, words] of Object.entries(ALIASES)) {
    if (words.some((word) => normalized === word || normalized.includes(word))) {
      const entry = universityInformation.find((item) => item.topic === canonical);
      if (entry) {
        return { found: true, topic: entry.topic, information: entry.information };
      }
    }
  }

  return {
    found: false,
    topic: normalized,
    message: `No information is available for "${normalized}". Tell the student this information is unavailable and suggest they contact academic administration.`,
  };
}
