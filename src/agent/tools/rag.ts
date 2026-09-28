import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { getProjectId } from "@/agent/workspace";
import { formatDocs, hybridRetrieve } from "@/lib/rag/retrieve";

export const searchMemoryTool = tool(
  async ({ query }, config) => {
    try {
      return formatDocs(await hybridRetrieve(getProjectId(config), query));
    } catch (error) {
      return `Error: search failed: ${(error as Error).message}`;
    }
  },
  {
    name: "search_memory",
    description:
      "Search this project's long-term memory (archived conversations, uploaded PDFs and ingested web pages). " +
      "Use it when the answer may be in something the user shared or discussed before.",
    schema: z.object({
      query: z.string().describe("What to look for, as a short question or keywords"),
    }),
  }
);
