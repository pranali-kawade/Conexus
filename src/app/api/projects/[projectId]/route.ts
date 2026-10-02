import { promises as fs } from "fs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getWorkspaceRoot } from "@/agent/workspace";
import { withAuth } from "@/lib/api/withAuth";
import { withHeaderHandler } from "@/lib/api/withHeaderHandler";
import { getVectorStore } from "@/lib/vector/pinecone";
import ParentChunk from "@/models/ParentChunk";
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

// DELETE /api/projects/[projectId] → { ok: true }. Also removes the project's stored data: its workspace
// folder (chat logs, files), its PDF/memory chunks in MongoDB and its vectors in Pinecone.
export const DELETE = withHeaderHandler(
  withAuth(async (_req, ctx: Ctx, user) => {
    const { projectId } = await ctx.params;
    const deleted = await ProjectService.getInstance().deleteProject(projectId, user.id);
    if (!deleted) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    // The project itself is gone at this point; a failed clean-up step is logged, not reported to the user.
    await fs.rm(getWorkspaceRoot(projectId), { recursive: true, force: true });
    await ParentChunk.deleteMany({ projectId });
    try {
      await getVectorStore(projectId).delete({ deleteAll: true, namespace: projectId });
      console.log(`[pinecone] deleted namespace ${projectId}`);
    } catch (error) {
      console.error(`[pinecone] could not delete namespace ${projectId}:`, error);
    }
    return NextResponse.json({ ok: true });
  })
);
