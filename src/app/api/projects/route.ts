import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api/withAuth";
import { withHeaderHandler } from "@/lib/api/withHeaderHandler";
import { ProjectService } from "@/services/ProjectService";

export const POST = withHeaderHandler(
  withAuth(async (_req, _ctx, user) => {
    const project = await ProjectService.getInstance().createProject(user.id);
    return NextResponse.json({ id: project.id }, { status: 201 });
  })
);
