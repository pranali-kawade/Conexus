import { lookup } from "node:dns/promises";
import { request as httpRequest, type IncomingMessage } from "node:http";
import { request as httpsRequest } from "node:https";
import { BlockList } from "node:net";
import { HumanMessage } from "@langchain/core/messages";
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { getVisionModel } from "@/lib/llm/factory";
import { stripThinking } from "@/lib/sanitize";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

const blocked = new BlockList();
for (const [address, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24],
  ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24],
  ["203.0.113.0", 24], ["224.0.0.0", 3],
] as const) blocked.addSubnet(address, prefix, "ipv4");
for (const [address, prefix] of [
  ["2001::", 23], ["2001:db8::", 32], ["2002::", 16], ["3fff::", 20],
] as const) blocked.addSubnet(address, prefix, "ipv6");
const globalV6 = new BlockList();
globalV6.addSubnet("2000::", 3, "ipv6");

async function downloadImage(input: string) {
  const signal = AbortSignal.timeout(15000);
  let url = new URL(input);
  for (let redirects = 0; redirects <= 3; redirects++) {
    const secure = url.protocol === "https:";
    if ((!secure && url.protocol !== "http:") || url.username || url.password || url.port) {
      throw new Error("Use a public HTTP or HTTPS image URL on the default port.");
    }
    const hostname = url.hostname.replace(/^\[|\]$/g, "");
    const { address, family } = await lookup(hostname);
    const kind = family === 6 ? "ipv6" : "ipv4";
    if (blocked.check(address, kind) || (family === 6 && !globalV6.check(address, "ipv6"))) {
      throw new Error("The image URL must resolve to a public address.");
    }

    // Use the validated address for the connection and the original hostname for TLS and HTTP.
    const request = secure ? httpsRequest : httpRequest;
    const res = await new Promise<IncomingMessage>((resolve, reject) => {
      request({
        hostname: address,
        servername: hostname,
        path: url.pathname + url.search,
        headers: { Host: url.host },
        agent: false,
        signal,
      }, resolve).on("error", reject).end();
    });

    try {
      const status = res.statusCode ?? 0;
      if ([301, 302, 303, 307, 308].includes(status) && res.headers.location) {
        url = new URL(res.headers.location, url);
        continue;
      }
      if (status < 200 || status >= 300) throw new Error(`Image download failed (HTTP ${status}).`);
      const mime = res.headers["content-type"]?.split(";")[0] ?? "";
      if (!mime.startsWith("image/")) throw new Error("The URL did not return an image.");
      if (Number(res.headers["content-length"]) > MAX_IMAGE_BYTES) throw new Error("The image is larger than 5 MB.");

      const chunks: Buffer[] = [];
      let size = 0;
      for await (const chunk of res as AsyncIterable<Buffer>) {
        size += chunk.length;
        if (size > MAX_IMAGE_BYTES) throw new Error("The image is larger than 5 MB.");
        chunks.push(chunk);
      }
      return { bytes: Buffer.concat(chunks, size), mime };
    } finally {
      res.destroy();
    }
  }
  throw new Error("The image URL redirected too many times.");
}

export async function describeImage(bytes: Buffer, mime: string, question?: string) {
  const response = await getVisionModel().invoke([
    new HumanMessage({
      content: [
        { type: "text", text: question || "Describe this image in detail. Transcribe legible text and label uncertain details." },
        { type: "image_url", image_url: { url: `data:${mime};base64,${bytes.toString("base64")}` } },
      ],
    }),
  ]);
  return stripThinking(response.text).trim();
}

export const readImageTool = tool(
  async ({ url, question }) => {
    try {
      const { bytes, mime } = await downloadImage(url);
      return await describeImage(bytes, mime, question) || "The model returned no description.";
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
