import type { Server } from "socket.io";
import type { Todo } from "@/agent/tools/todos";

// Events the server pushes to the browser for one project (room "project:<projectId>").
export type ServerEvents = {
  "tool-start": { toolCallId: string; name: string; args: unknown };
  "tool-end": { toolCallId: string; name: string; ok: boolean; ms: number; nodeId?: string };
  "update-todos": { todos: Todo[] };
  "node-active": { nodeId: string };
  "run-done": Record<string, never>;
  "tree-updated": Record<string, never>;
};

// server.mts creates the Socket.io server and stores it on globalThis, because API routes are loaded by
// Next.js separately and can't import it directly.
const g = globalThis as typeof globalThis & { io?: Server };

export function emitToProject<E extends keyof ServerEvents>(projectId: string, event: E, data: ServerEvents[E]): void {
  // No io (e.g. started with plain `next dev`) → live updates are skipped, nothing else breaks.
  g.io?.to(`project:${projectId}`).emit(event, data);
}
