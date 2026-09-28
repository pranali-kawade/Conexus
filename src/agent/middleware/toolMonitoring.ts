import { createMiddleware } from "langchain";
import { toolNodeId } from "@/components/canvas/utils/buildNodes";
import { emitToProject } from "@/lib/socket";

// Logs every tool call an agent makes: name + arguments before, duration + result after.
// Uses LangChain v1's agent middleware (`wrapToolCall` runs around each tool execution).
// The same information goes to the browser as Socket.io `tool-start` / `tool-end` events. When a saved
// workflow is running, the run config also carries the current agent's id, so the tool's canvas node
// can be marked active (`node-active`) and cleared again on `tool-end`.
export const toolMonitoringMiddleware = createMiddleware({
  name: "ToolMonitoring",
  wrapToolCall: async (request, handler) => {
    const { name, args } = request.toolCall;
    const toolCallId = request.toolCall.id ?? name;
    const { projectId, activeAgentId } = request.runtime.configurable ?? {};
    const emit = typeof projectId === "string";
    const nodeId = typeof activeAgentId === "string" ? toolNodeId(activeAgentId, name) : undefined;

    console.log(`[tool] start ${name} args=${JSON.stringify(args)}`);
    if (emit) {
      emitToProject(projectId, "tool-start", { toolCallId, name, args });
      if (nodeId) emitToProject(projectId, "node-active", { nodeId });
    }
    const startedAt = Date.now();

    try {
      const result = await handler(request);
      const ms = Date.now() - startedAt;
      console.log(`[tool] end ${name} ok in ${ms}ms`);
      if (emit) emitToProject(projectId, "tool-end", { toolCallId, name, ok: true, ms, nodeId });
      return result;
    } catch (error) {
      const ms = Date.now() - startedAt;
      console.error(`[tool] end ${name} FAILED in ${ms}ms:`, error);
      if (emit) emitToProject(projectId, "tool-end", { toolCallId, name, ok: false, ms, nodeId });
      throw error;
    }
  },
});
