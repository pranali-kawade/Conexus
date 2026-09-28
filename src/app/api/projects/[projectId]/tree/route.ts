import { NextResponse } from "next/server";
import { z } from "zod";
import { withAuth } from "@/lib/api/withAuth";
import { withHeaderHandler } from "@/lib/api/withHeaderHandler";
import { agentTreeSchema } from "@/lib/agentTree/schema";
import { ProjectService } from "@/services/ProjectService";

type Ctx = { params: Promise<{ projectId: string }> };

// PUT /api/projects/[projectId]/tree  body: AgentTree → { project }
// Invalid trees get a 400 with Zod's messages so the user (or agent) can see what to fix.
export const PUT = withHeaderHandler(
  withAuth(async (req, ctx: Ctx, user) => {
    const { projectId } = await ctx.params;
    const parsed = agentTreeSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: z.prettifyError(parsed.error) }, { status: 400 });
    }

    const project = await ProjectService.getInstance().updateTree(projectId, user.id, parsed.data);
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    return NextResponse.json({ project });
  })
);
