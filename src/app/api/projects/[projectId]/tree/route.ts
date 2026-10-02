import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api/withAuth";
import { badRequest, withHeaderHandler } from "@/lib/api/withHeaderHandler";
import { agentTreeSchema } from "@/lib/agentTree/schema";
import { ProjectService } from "@/services/ProjectService";

type Ctx = { params: Promise<{ projectId: string }> };

// PUT /api/projects/[projectId]/tree  body: AgentTree → { project }
// Invalid trees get a 400 with a plain message (the Zod details are logged on the server).
export const PUT = withHeaderHandler(
  withAuth(async (req, ctx: Ctx, user) => {
    const { projectId } = await ctx.params;
    const parsed = agentTreeSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return badRequest(parsed.error, "This workflow can't be saved yet. Make sure every agent has a name and the chat input is connected.");
    }

    const project = await ProjectService.getInstance().updateTree(projectId, user.id, parsed.data);
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    return NextResponse.json({ project });
  })
);
