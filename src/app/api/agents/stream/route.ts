import { HumanMessage } from "@langchain/core/messages";
import { NextResponse } from "next/server";
import { z } from "zod";
import { buildGraph } from "@/agent/graph";
import { assemble } from "@/agent/memory/ContextAssembler";
import { MemoryManager } from "@/agent/memory/MemoryManager";
import { withAuth } from "@/lib/api/withAuth";
import { withHeaderHandler } from "@/lib/api/withHeaderHandler";
import { appendMessage } from "@/lib/chatHistory";
import { forwardAnswerTokens, sseResponse } from "@/lib/sse";
import { ProjectService } from "@/services/ProjectService";

const bodySchema = z.object({
  projectId: z.string().min(1),
  message: z.string().trim().min(1, "Message cannot be empty").max(8000, "Message is too long"),
});

// POST /api/agents/stream  body: { projectId, message } → SSE stream of the assistant's answer.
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

    // Build the memory context before logging the new message, so it isn't in "today's log" twice.
    const memoryContext = await assemble({ projectId, userMessage: message });
    await appendMessage(projectId, "user", message);

    const graph = buildGraph();
    return sseResponse(async (send) => {
      // "messages" mode yields [chunk, metadata] for every LLM token inside the graph (including nested
      // agents). recursionLimit caps the number of graph steps so a run can't loop forever.
      const chunks = await graph.stream(
        { messages: [new HumanMessage(message)], projectId },
        { streamMode: "messages", recursionLimit: 25, signal: req.signal, configurable: { projectId, userId: user.id, memoryContext } }
      );
      const answer = await forwardAnswerTokens(chunks, send);
      await appendMessage(projectId, "assistant", answer);
    });
  })
);
