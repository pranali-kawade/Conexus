import { AIMessageChunk, type BaseMessage } from "@langchain/core/messages";
import type { GoogleWrite } from "@/lib/google/writeApproval";
import { ANSWER_TAG } from "@/lib/llm/factory";
import { createStreamFilter, stripThinking } from "@/lib/sanitize";

// Events sent to the browser, one per `data: <json>\n\n` line.
export type StreamEvent =
  | { type: "token"; content: string }
  | { type: "result"; content: string }
  | ({ type: "approval"; id: string } & GoogleWrite)
  | { type: "approval-closed"; id: string }
  | { type: "done" }
  | { type: "error"; message: string };

type Send = (event: StreamEvent) => void;

// Stream updates to the browser. Closing the stream cancels the run.
export function sseResponse(run: (send: Send, streamSignal: AbortSignal) => Promise<void>): Response {
  const encoder = new TextEncoder();
  const cancellation = new AbortController();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send: Send = (event) => {
        if (!cancellation.signal.aborted) controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      };
      try {
        await run(send, cancellation.signal);
        send({ type: "done" });
      } catch (error) {
        if (cancellation.signal.aborted) {
          console.log("[sse] run stopped by the user");
        } else {
          console.error("[sse] run failed:", error);
          send({ type: "error", message: error instanceof Error ? error.message : "The run failed" });
        }
      } finally {
        if (!cancellation.signal.aborted) {
          controller.close();
          cancellation.abort();
        }
      }
    },
    cancel() {
      cancellation.abort();
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" },
  });
}

// Stream only the visible answer and return it for chat history.
export async function forwardAnswerTokens(
  chunks: AsyncIterable<[BaseMessage, Record<string, unknown>]>,
  send: Send
): Promise<string> {
  let fullText = ""; // backend buffer of the whole answer
  const filter = createStreamFilter();

  for await (const [chunk, metadata] of chunks) {
    if (AIMessageChunk.isInstance(chunk) && chunk.usage_metadata) {
      console.log(
        `[llm] ${String(metadata.langgraph_node ?? "graph")} model=${String(metadata.ls_model_name ?? "?")} tokens=${chunk.usage_metadata.total_tokens}`
      );
    }
    // Only the answering agents' tokens go to the user (not compression, summaries or sub-agents).
    const tags = metadata.tags;
    if (!Array.isArray(tags) || !tags.includes(ANSWER_TAG) || !chunk.text) continue;

    fullText += chunk.text;
    const visible = filter.push(chunk.text);
    if (visible) send({ type: "token", content: visible });
  }

  const rest = filter.flush();
  if (rest) send({ type: "token", content: rest });
  return stripThinking(fullText);
}
