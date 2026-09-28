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

export const chatPdfTool = tool(
  async ({ question }, config) => {
    try {
      const docs = await hybridRetrieve(getProjectId(config), question, 5, true);
      return docs.length === 0 ? "No uploaded PDF contains an answer to this. Has a PDF been uploaded?" : formatDocs(docs);
    } catch (error) {
      return `Error: PDF search failed: ${(error as Error).message}`;
    }
  },
  {
    name: "chat_pdf",
    description:
      "Answer questions from the PDFs uploaded to this project. Returns the relevant passages with the file name; " +
      "base your answer on them and mention the file.",
    schema: z.object({ question: z.string().describe("The question to answer from the PDFs") }),
  }
);
