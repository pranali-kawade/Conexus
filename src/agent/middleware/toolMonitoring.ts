import { createMiddleware } from "langchain";
import { emitToProject } from "@/lib/socket";

// Logs every tool call an agent makes: name + arguments before, duration + result after.
// Uses LangChain v1's agent middleware (`wrapToolCall` runs around each tool execution).
// The same information goes to the browser as Socket.io `tool-start` / `tool-end` events.
export const toolMonitoringMiddleware = createMiddleware({
  name: "ToolMonitoring",
  wrapToolCall: async (request, handler) => {
    const { name, args } = request.toolCall;
    const toolCallId = request.toolCall.id ?? name;
    const projectId = request.runtime.configurable?.projectId;
    const emit = typeof projectId === "string";

    console.log(`[tool] start ${name} args=${JSON.stringify(args)}`);
    if (emit) emitToProject(projectId, "tool-start", { toolCallId, name, args });
    const startedAt = Date.now();

    try {
      const result = await handler(request);
      const ms = Date.now() - startedAt;
      console.log(`[tool] end ${name} ok in ${ms}ms`);
      if (emit) emitToProject(projectId, "tool-end", { toolCallId, name, ok: true, ms });
      return result;
    } catch (error) {
      const ms = Date.now() - startedAt;
      console.error(`[tool] end ${name} FAILED in ${ms}ms:`, error);
      if (emit) emitToProject(projectId, "tool-end", { toolCallId, name, ok: false, ms });
      throw error;
    }
  },
});
