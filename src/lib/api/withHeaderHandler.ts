import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

// What users see when something unexpected fails. The real error is only logged on the server.
export const GENERIC_ERROR = "Something went wrong. Please try again.";

// Outermost wrapper for every API route: any error thrown inside is logged and becomes a friendly JSON 500.
export function withHeaderHandler<Ctx>(handler: (req: NextRequest, ctx: Ctx) => Promise<Response>) {
  return async (req: NextRequest, ctx: Ctx): Promise<Response> => {
    try {
      return await handler(req, ctx);
    } catch (error) {
      console.error(`[api] ${req.method} ${req.nextUrl.pathname} failed:`, error);
      return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 });
    }
  };
}

// 400 response for input that failed Zod validation: the details are logged, the user gets `message`.
export function badRequest(error: z.ZodError, message = "That request wasn't valid. Please try again."): Response {
  console.warn("[api] invalid input:", z.prettifyError(error));
  return NextResponse.json({ error: message }, { status: 400 });
}
