import { NextResponse } from "next/server";
import { z } from "zod";
import { withAuth } from "@/lib/api/withAuth";
import { withHeaderHandler } from "@/lib/api/withHeaderHandler";
import { decideGoogleWrite } from "@/lib/google/writeApproval";

const bodySchema = z.object({ id: z.uuid(), approved: z.boolean() });

export const POST = withHeaderHandler(
  withAuth(async (req, _ctx, user) => {
    if (req.headers.get("content-type")?.split(";")[0] !== "application/json") {
      return NextResponse.json({ error: "Expected JSON" }, { status: 415 });
    }
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid approval decision" }, { status: 400 });
    }
    const { id, approved } = parsed.data;
    if (!decideGoogleWrite(id, user.id, approved)) {
      return NextResponse.json({ error: "This approval is no longer available." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  })
);
