import { randomUUID } from "node:crypto";
import type { RunnableConfig } from "@langchain/core/runnables";
import type { StreamEvent } from "@/lib/sse";

export type GoogleWrite = {
  action: "Send email" | "Create calendar event" | "Append spreadsheet row" | "Create spreadsheet";
  details: Record<string, string | string[]>;
};

type PendingApproval = { userId: string; finish: (approved: boolean) => void };

// The decision route and the streaming route run on the same custom server.
const server = globalThis as typeof globalThis & { googleWriteApprovals?: Map<string, PendingApproval> };
const pending = server.googleWriteApprovals ??= new Map();

export function decideGoogleWrite(id: string, userId: string, approved: boolean): boolean {
  const approval = pending.get(id);
  if (!approval || approval.userId !== userId) return false;
  approval.finish(approved);
  return true;
}

export function requestGoogleWrite(
  userId: string,
  signal: AbortSignal,
  send: (event: StreamEvent) => void,
  write: GoogleWrite
): Promise<boolean> {
  if (signal.aborted) return Promise.resolve(false);
  const id = randomUUID();

  return new Promise((resolve) => {
    function cancel() {
      finish(false);
    }
    function finish(approved: boolean) {
      pending.delete(id);
      clearTimeout(timeout);
      signal.removeEventListener("abort", cancel);
      resolve(approved && !signal.aborted);
      if (!signal.aborted) send({ type: "approval-closed", id });
    }
    // A disconnected or unattended run must never leave a write waiting indefinitely.
    const timeout = setTimeout(cancel, 120_000);
    pending.set(id, { userId, finish });
    signal.addEventListener("abort", cancel, { once: true });
    send({ type: "approval", id, ...write });
  });
}

export async function approveGoogleWrite(config: RunnableConfig, write: GoogleWrite): Promise<boolean> {
  const request: unknown = config.configurable?.requestGoogleWrite;
  if (typeof request !== "function" || config.signal?.aborted) return false;
  const approved: unknown = await request(write);
  return approved === true && !config.signal?.aborted;
}
