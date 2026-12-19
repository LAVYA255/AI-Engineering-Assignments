import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { getUniversityInformation } from "../services/university.lookup.js";

/**
 * Wrap the plain JavaScript lookup as a LangChain tool. The name and
 * description are what the model sees; the schema is what Zod validates before
 * the callback runs.
 */
export function createUniversityTool({ logger = console } = {}) {
  return tool(
    async ({ topic }) => {
      // Log real executions so the terminal shows the tool actually ran.
      logger.log(`[tool] get_university_information topic="${topic}"`);
      const result = getUniversityInformation(topic);
      return JSON.stringify(result);
    },
    {
      name: "get_university_information",
      description:
        "Look up official university policy for one topic. Topics available: attendance, examination, fees, library, assignments, scholarship. Returns the policy text or a not-found result. Use this for every university-specific fact.",
      schema: z.object({
        topic: z
          .string()
          .describe("The policy topic to look up, such as attendance, fees, library, examination, assignments or scholarship."),
      }),
    },
  );
}
