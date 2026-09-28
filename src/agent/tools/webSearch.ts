import { tool } from "@langchain/core/tools";
import Exa from "exa-js";
import { z } from "zod";

const TEXT_CHARS = 500; // short page text per result keeps the model's context (and cost) small

let exa: Exa | null = null;

function getExa(): Exa {
  if (!process.env.EXA_API_KEY) throw new Error("EXA_API_KEY is not set in .env.local");
  if (!exa) exa = new Exa(process.env.EXA_API_KEY);
  return exa;
}

export const webSearchTool = tool(
  async ({ query, numResults }) => {
    try {
      const res = await getExa().search(query, {
        numResults,
        contents: { text: { maxCharacters: TEXT_CHARS } },
      });
      console.log(`[exa] search results=${res.results.length} numResults=${numResults}`);
      if (res.results.length === 0) return "No results.";
      return res.results
        .map((r, i) => `${i + 1}. ${r.title ?? "(no title)"}\n${r.url}\n${(r.text ?? "").trim()}`)
        .join("\n\n");
    } catch (error) {
      return `Error: web search failed: ${(error as Error).message}`;
    }
  },
  {
    name: "web_search",
    description: "Search the web (Exa). Returns titles, URLs and a short text excerpt for each result.",
    schema: z.object({
      query: z.string().describe("What to search for"),
      numResults: z.number().int().min(1).max(5).default(3).describe("How many results (1-5, default 3)"),
    }),
  }
);
