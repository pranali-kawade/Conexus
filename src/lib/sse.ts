import { AIMessageChunk, type BaseMessage } from "@langchain/core/messages";
import { ANSWER_TAG } from "@/lib/llm/factory";
import { createStreamFilter, stripThinking } from "@/lib/sanitize";

// Events sent to the browser, one per `data: <json>\n\n` line.
export type StreamEvent =
  | { type: "token"; content: string }
  | { type: "done" }
  | { type: "error"; message: string };

type Send = (event: StreamEvent) => void;

// Wraps `run` in a Server-Sent Events response. `run` sends events; afterwards a `done` event is sent, or an
// `error` event if it threw, and the stream is closed. If the user presses Stop, the browser cancels the
// stream: we stop writing to it (the route also passes req.signal to the agents, which ends the run).
export function sseResponse(run: (send: Send) => Promise<void>): Response {
  const encoder = new TextEncoder();
  let cancelled = false;
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send: Send = (event) => {
        if (!cancelled) controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      };
      try {
        await run(send);
        send({ type: "done" });
      } catch (error) {
        if (cancelled) {
          console.log("[sse] run stopped by the user");
        } else {
          console.error("[sse] run failed:", error);
          send({ type: "error", message: error instanceof Error ? error.message : "The run failed" });
        }
      } finally {
        if (!cancelled) controller.close();
      }
    },
    cancel() {
      cancelled = true;
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" },
  });
}

// Reads a LangGraph `streamMode: "messages"` stream ([chunk, metadata] pairs) and forwards only tokens from
// models tagged ANSWER_TAG, with <think>/<transfer> blocks removed even when split across chunks.
// Logs every LLM call's token usage. Returns the full visible answer (for the chat log).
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
