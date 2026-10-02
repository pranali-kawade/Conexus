import { NextResponse } from "next/server";
import { z } from "zod";
import { withAuth } from "@/lib/api/withAuth";
import { withHeaderHandler } from "@/lib/api/withHeaderHandler";
import { ProjectService } from "@/services/ProjectService";

const MAX_LIMIT = 50;

const listQuerySchema = z.object({
  skip: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).default(12),
});

// GET /api/projects?skip=0&limit=12 → { projects, hasMore }
export const GET = withHeaderHandler(
  withAuth(async (req, _ctx, user) => {
    const params = req.nextUrl.searchParams;
    const parsed = listQuerySchema.safeParse({
      skip: params.get("skip") ?? undefined,
      limit: params.get("limit") ?? undefined,
    });
    if (!parsed.success) {
      return NextResponse.json({ error: z.prettifyError(parsed.error) }, { status: 400 });
    }

    const skip = parsed.data.skip;
    const limit = Math.min(parsed.data.limit, MAX_LIMIT);

    // Ask for one extra project: if it comes back, there is at least one more page.
    const projects = await ProjectService.getInstance().getProjects(user.id, skip, limit + 1);
    return NextResponse.json({ projects: projects.slice(0, limit), hasMore: projects.length > limit });
  })
);

export const POST = withHeaderHandler(
  withAuth(async (_req, _ctx, user) => {
    const project = await ProjectService.getInstance().createProject(user.id);
    return NextResponse.json({ id: project.id }, { status: 201 });
  })
);
