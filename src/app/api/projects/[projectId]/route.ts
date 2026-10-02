import { NextResponse } from "next/server";
import { z } from "zod";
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

const renameSchema = z.object({
  name: z.string().trim().min(1, "Name cannot be empty").max(100, "Name is too long"),
});

// PUT /api/projects/[projectId]  body: { name } → { project }
export const PUT = withHeaderHandler(
  withAuth(async (req, ctx: Ctx, user) => {
    const { projectId } = await ctx.params;
    const parsed = renameSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: z.prettifyError(parsed.error) }, { status: 400 });
    }

    const project = await ProjectService.getInstance().updateProject(projectId, user.id, parsed.data);
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    return NextResponse.json({ project });
  })
);
