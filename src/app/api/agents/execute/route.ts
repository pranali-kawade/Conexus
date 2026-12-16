import type { BaseMessage } from "@langchain/core/messages";
import { NextResponse } from "next/server";
import { z } from "zod";
import { buildTreeAgent, executionResult } from "@/agent/executeTree";
import { agentTreeSchema } from "@/lib/agentTree/schema";
import type { ChatMessage } from "@/lib/chatHistory";
import { withAuth } from "@/lib/api/withAuth";
import { withHeaderHandler } from "@/lib/api/withHeaderHandler";
import { requestGoogleWrite, type GoogleWrite } from "@/lib/google/writeApproval";
import { emitToProject } from "@/lib/socket";
import { forwardAnswerTokens, sseResponse } from "@/lib/sse";
import { ProjectService } from "@/services/ProjectService";

const bodySchema = z.object({
  projectId: z.string().min(1),
  message: z.string().trim().min(1).max(8000),
});

export const GET = withHeaderHandler(
  withAuth(async (req, _ctx, user) => {
    const projectId = req.nextUrl.searchParams.get("projectId") ?? "";
    const messages = await ProjectService.getInstance().getExecutionHistory(projectId, user.id);
    if (!messages) return NextResponse.json({ error: "Project not found" }, { status: 404 });
    return NextResponse.json({ messages });
  })
);

// POST /api/agents/execute  body: { projectId, message } → SSE stream of the saved workflow's answer.
// The tree is always loaded from the database (never taken from the request).
export const POST = withHeaderHandler(
  withAuth(async (req, _ctx, user) => {
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: z.prettifyError(parsed.error) }, { status: 400 });
    }
    const { projectId, message } = parsed.data;
    const projects = ProjectService.getInstance();

    const project = await projects.getProject(projectId, user.id);
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    const tree = agentTreeSchema.safeParse(project.agentTree);
    if (!tree.success) {
      return NextResponse.json({ error: project.agentTree ? z.prettifyError(tree.error) : "Save a workflow first" }, { status: 400 });
    }

    const history = await projects.getExecutionHistory(projectId, user.id, 18);
    if (!history) return NextResponse.json({ error: "Project not found" }, { status: 404 });
    const input: ChatMessage = { role: "user", content: message };
    const messages = [...history, input];
    return sseResponse(async (send, streamSignal) => {
      const signal = AbortSignal.any([req.signal, streamSignal]);
      emitToProject(projectId, "node-active", { nodeId: tree.data.root.id });
      let answer = "";
      let lastMessages: BaseMessage[] = [];
      try {
        const chunks = await buildTreeAgent(tree.data).stream(
          { messages },
          {
            streamMode: ["messages", "values"],
            recursionLimit: 25,
            signal,
            configurable: {
              projectId,
              userId: user.id,
              activeAgentId: tree.data.root.id,
              requestGoogleWrite: (write: GoogleWrite) => requestGoogleWrite(user.id, signal, send, write),
            },
          }
        );
        // Stream text as it arrives and keep the final messages for the saved answer.
        async function* streamedMessages() {
          for await (const [mode, value] of chunks) {
            if (mode === "messages") yield value;
            else lastMessages = value.messages.slice(messages.length);
          }
        }

        await forwardAnswerTokens(streamedMessages(), (event) => {
          if (event.type === "token") answer += event.content;
          send(event);
        });
        if (!signal.aborted) {
          const result = executionResult(lastMessages);
          answer = result || answer.trim() || "The workflow finished without returning a result.";
          send({ type: "result", content: answer });
        }
      } catch (error) {
        if (signal.aborted) return;
        const message = error instanceof Error ? error.message : "The workflow failed.";
        answer += `\n\n**Error:** ${message}`;
        throw error;
      } finally {
        emitToProject(projectId, "run-done", {});
        const savedAnswer = answer.trim() || (signal.aborted ? "Execution stopped." : "");
        await projects.appendExecutionTurn(projectId, user.id, [
          input,
          ...(savedAnswer ? [{ role: "assistant" as const, content: savedAnswer }] : []),
        ]);
      }
    });
  })
);
