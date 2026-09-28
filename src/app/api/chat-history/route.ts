import { NextResponse } from "next/server";
import { z } from "zod";
import { withAuth } from "@/lib/api/withAuth";
import { withHeaderHandler } from "@/lib/api/withHeaderHandler";
import { readHistory } from "@/lib/chatHistory";
import { ProjectService } from "@/services/ProjectService";

const querySchema = z.object({ projectId: z.string().min(1, "projectId is required") });

// GET /api/chat-history?projectId=... → { messages: [{ role, content }] }, oldest first.
export const GET = withHeaderHandler(
  withAuth(async (req, _ctx, user) => {
    const parsed = querySchema.safeParse({ projectId: req.nextUrl.searchParams.get("projectId") ?? "" });
    if (!parsed.success) {
      return NextResponse.json({ error: z.prettifyError(parsed.error) }, { status: 400 });
    }

    const project = await ProjectService.getInstance().getProject(parsed.data.projectId, user.id);
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const messages = await readHistory(project.id);
    return NextResponse.json({ messages });
  })
);
