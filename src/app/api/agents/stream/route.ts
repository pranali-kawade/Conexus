import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { NextResponse } from "next/server";
import { z } from "zod";
import { assemble } from "@/agent/memory/ContextAssembler";
import { MemoryManager } from "@/agent/memory/MemoryManager";
import { withAuth } from "@/lib/api/withAuth";
import { withHeaderHandler } from "@/lib/api/withHeaderHandler";
import { appendMessage } from "@/lib/chatHistory";
import { getSmallModel } from "@/lib/llm/factory";
import { createStreamFilter, stripThinking } from "@/lib/sanitize";
import { ProjectService } from "@/services/ProjectService";

// Events sent to the browser, one per `data: <json>\n\n` line.
export type StreamEvent =
  | { type: "token"; content: string }
  | { type: "done" }
  | { type: "error"; message: string };

const bodySchema = z.object({
  projectId: z.string().min(1),
  message: z.string().trim().min(1, "Message cannot be empty").max(8000, "Message is too long"),
});

export const POST = withHeaderHandler(
  withAuth(async (req, _ctx, user) => {
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: z.prettifyError(parsed.error) }, { status: 400 });
    }
    const { projectId, message } = parsed.data;

    const project = await ProjectService.getInstance().getProject(projectId, user.id);
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    // Once per past day: summarize and vectorize old daily logs. A failure here must not block the chat.
    try {
      await new MemoryManager(projectId).archivePastDays();
    } catch (error) {
      console.error("[memory] archiving past days failed:", error);
    }

    // Build the system prompt before logging the new message, so it isn't in "today's log" twice.
    const systemPrompt = await assemble({ projectId, userMessage: message });
    await appendMessage(projectId, "user", message);

    const model = getSmallModel();
    const encoder = new TextEncoder();

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (event: StreamEvent) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
        };

        // Backend buffer: the whole assistant answer, collected chunk by chunk, so we can log it at the end.
        let fullText = "";
        // Hides <think>/<transfer> blocks from the tokens we forward, even when a tag is split across chunks.
        const filter = createStreamFilter();

        try {
          const chunks = await model.stream([new SystemMessage(systemPrompt), new HumanMessage(message)]);
          let tokensUsed: number | undefined;
          for await (const chunk of chunks) {
            if (chunk.text) {
              fullText += chunk.text;
              const visible = filter.push(chunk.text);
              if (visible) send({ type: "token", content: visible });
            }
            if (chunk.usage_metadata) tokensUsed = chunk.usage_metadata.total_tokens;
          }
          const rest = filter.flush();
          if (rest) send({ type: "token", content: rest });

          console.log(`[llm] chat stream model=${process.env.LLM_SMALL_MODEL} tokens=${tokensUsed ?? "n/a"}`);
          await appendMessage(projectId, "assistant", stripThinking(fullText));
          send({ type: "done" });
        } catch (error) {
          console.error("[llm] chat stream failed:", error);
          send({ type: "error", message: error instanceof Error ? error.message : "The model call failed" });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  })
);
