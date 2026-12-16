import { NextResponse, type NextRequest } from "next/server";
import { getAuth } from "@/lib/auth";

export type AuthUser = Awaited<ReturnType<typeof getAuth>>["$Infer"]["Session"]["user"];

// Gets the Better Auth session from the request cookies. No session → 401; otherwise the handler
// receives the logged-in user as a third argument.
export function withAuth<Ctx>(
  handler: (req: NextRequest, ctx: Ctx, user: AuthUser) => Promise<Response>
) {
  return async (req: NextRequest, ctx: Ctx): Promise<Response> => {
    const session = await (await getAuth()).api.getSession({ headers: req.headers });
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return handler(req, ctx, session.user);
  };
}
