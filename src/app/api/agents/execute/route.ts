import { NextResponse } from "next/server";
import { z } from "zod";
import { buildTreeAgent } from "@/agent/executeTree";
import { agentTreeSchema } from "@/lib/agentTree/schema";
import { withAuth } from "@/lib/api/withAuth";
import { withHeaderHandler } from "@/lib/api/withHeaderHandler";
import { emitToProject } from "@/lib/socket";
import { forwardAnswerTokens, sseResponse } from "@/lib/sse";
import { ProjectService } from "@/services/ProjectService";

const bodySchema = z.object({
  projectId: z.string().min(1),
  // The Execution tab's conversation so far (last message = the new user message). Capped to keep runs cheap.
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(8000) }))
    .min(1)
    .max(20),
});

// POST /api/agents/execute  body: { projectId, messages } → SSE stream of the saved workflow's answer.
// The tree is always loaded from the database (never taken from the request).
export const POST = withHeaderHandler(
  withAuth(async (req, _ctx, user) => {
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: z.prettifyError(parsed.error) }, { status: 400 });
    }
    const { projectId, messages } = parsed.data;

    const project = await ProjectService.getInstance().getProject(projectId, user.id);
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    const tree = agentTreeSchema.safeParse(project.agentTree);
    if (!tree.success) {
      return NextResponse.json({ error: "Save a workflow first" }, { status: 400 });
    }

    const agent = buildTreeAgent(tree.data);
    return sseResponse(async (send) => {
      emitToProject(projectId, "node-active", { nodeId: tree.data.root.id });
      try {
        const chunks = await agent.stream(
          { messages },
          { streamMode: "messages", recursionLimit: 25, signal: req.signal, configurable: { projectId, userId: user.id, activeAgentId: tree.data.root.id } }
        );
        await forwardAnswerTokens(chunks, send);
      } finally {
        emitToProject(projectId, "run-done", {});
      }
    });
  })
);
