import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api/withAuth";
import { withHeaderHandler } from "@/lib/api/withHeaderHandler";
import { ProjectService } from "@/services/ProjectService";

type Ctx = { params: Promise<{ projectId: string }> };

// GET /api/projects/[projectId] → { project }, or 404 if it doesn't exist or isn't this user's.
export const GET = withHeaderHandler(
  withAuth(async (_req, ctx: Ctx, user) => {
    const { projectId } = await ctx.params;
    const project = await ProjectService.getInstance().getProject(projectId, user.id);
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    return NextResponse.json({ project });
  })
);
