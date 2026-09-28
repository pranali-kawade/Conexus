import { NextResponse, type NextRequest } from "next/server";

// Outermost wrapper for every API route: any error thrown inside becomes a JSON 500 response.
export function withHeaderHandler<Ctx>(handler: (req: NextRequest, ctx: Ctx) => Promise<Response>) {
  return async (req: NextRequest, ctx: Ctx): Promise<Response> => {
    try {
      return await handler(req, ctx);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Internal server error";
      console.error(`[api] ${req.method} ${req.nextUrl.pathname} failed:`, error);
      return NextResponse.json({ error: message }, { status: 500 });
    }
  };
}
