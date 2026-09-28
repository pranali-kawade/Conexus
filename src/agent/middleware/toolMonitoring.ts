import { createMiddleware } from "langchain";

// Logs every tool call an agent makes: name + arguments before, duration + result after.
// Uses LangChain v1's agent middleware (`wrapToolCall` runs around each tool execution).
export const toolMonitoringMiddleware = createMiddleware({
  name: "ToolMonitoring",
  wrapToolCall: async (request, handler) => {
    const { name, args } = request.toolCall;
    console.log(`[tool] start ${name} args=${JSON.stringify(args)}`);
    const startedAt = Date.now();

    try {
      const result = await handler(request);
      console.log(`[tool] end ${name} ok in ${Date.now() - startedAt}ms`);
      return result;
    } catch (error) {
      console.error(`[tool] end ${name} FAILED in ${Date.now() - startedAt}ms:`, error);
      throw error;
    }
  },
});
