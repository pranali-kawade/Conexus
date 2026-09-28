import { HumanMessage } from "@langchain/core/messages";
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { getVisionModel } from "@/lib/llm/factory";
import { stripThinking } from "@/lib/sanitize";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export const readImageTool = tool(
  async ({ url, question }) => {
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "Error: only http(s) image URLs are supported.";

      // 1. Download the image.
      const res = await fetch(parsed, { signal: AbortSignal.timeout(15000) });
      if (!res.ok) return `Error: could not download the image (HTTP ${res.status}).`;
      const mime = res.headers.get("content-type")?.split(";")[0] ?? "";
      if (!mime.startsWith("image/")) return `Error: the URL is not an image (content-type "${mime}").`;
      const bytes = Buffer.from(await res.arrayBuffer());
      if (bytes.length > MAX_IMAGE_BYTES) return "Error: the image is larger than 5 MB.";

      // 2. Send it to the vision model as a base64 data URL.
      const response = await getVisionModel().invoke([
        new HumanMessage({
          content: [
            { type: "text", text: question || "Describe this image in detail. Include any visible text." },
            { type: "image_url", image_url: { url: `data:${mime};base64,${bytes.toString("base64")}` } },
          ],
        }),
      ]);
      console.log(
        `[llm] read_image model=${process.env.LLM_VISION_MODEL} tokens=${response.usage_metadata?.total_tokens ?? "n/a"}`
      );
      return stripThinking(response.text) || "The model returned no description.";
    } catch (error) {
      return `Error: could not read the image: ${(error as Error).message}`;
    }
  },
  {
    name: "read_image",
    description: "Look at an image from a URL and return a text description (or answer a question about it).",
    schema: z.object({
      url: z.string().describe("Public http(s) URL of the image"),
      question: z.string().optional().describe("What to look for; leave empty for a general description"),
    }),
  }
);
