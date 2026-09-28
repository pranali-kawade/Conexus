import { tool, type StructuredToolInterface } from "@langchain/core/tools";
import { createAgent } from "langchain";
import { z } from "zod";
import { toolMonitoringMiddleware } from "@/agent/middleware/toolMonitoring";
import { appendFileTool, globFilesTool, grepFilesTool, readFileTool, writeFileTool } from "@/agent/tools/fs";
import { searchMemoryTool } from "@/agent/tools/rag";
import { getProjectId } from "@/agent/workspace";
import type { AgentNode, AgentTree } from "@/lib/agentTree/schema";
import { ANSWER_TAG, getModel, MAX_TOKENS } from "@/lib/llm/factory";
import { stripThinking } from "@/lib/sanitize";
import { emitToProject } from "@/lib/socket";

// Sub-agents deeper than this are not reachable (root = 0).
const MAX_DEPTH = 2;

// Tools a saved tree can use, by name.
export const AVAILABLE_TOOLS: Record<string, StructuredToolInterface> = {
  search_memory: searchMemoryTool,
  write_file: writeFileTool,
  read_file: readFileTool,
  append_file: appendFileTool,
  glob_files: globFilesTool,
  grep_files: grepFilesTool,
};

// "Weather Researcher" → "ask_weather_researcher" (tool names allow only letters, digits, _ and -).
function delegateToolName(name: string, used: Set<string>): string {
  const base = `ask_${name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40) || "agent"}`;
  let candidate = base;
  for (let i = 2; used.has(candidate); i++) candidate = `${base}_${i}`;
  used.add(candidate);
  return candidate;
}

// A child agent, wrapped as a tool its parent can call: "ask_<name>(task)". Running it marks the child's
// canvas node as active and returns the child's final answer.
function delegateTool(child: AgentNode, depth: number, toolName: string): StructuredToolInterface {
  return tool(
    async ({ task }, config) => {
      const projectId = getProjectId(config);
      emitToProject(projectId, "node-active", { nodeId: child.id });
      try {
        const result = await buildAgent(child, depth, false).invoke(
          { messages: [{ role: "user", content: task }] },
          // activeAgentId lets the tool middleware light up this child's tool nodes on the canvas.
          { ...config, recursionLimit: 25, configurable: { ...config.configurable, activeAgentId: child.id } }
        );
        const last = result.messages[result.messages.length - 1];
        return stripThinking(last?.text ?? "") || `${child.name} finished without an answer.`;
      } catch (error) {
        return `Error: the "${child.name}" agent failed: ${(error as Error).message}`;
      }
    },
    {
      name: toolName,
      description: `Give a task to the "${child.name}" agent. ${child.description}`.trim(),
      schema: z.object({ task: z.string().describe("What this agent should do, with all needed details") }),
    }
  );
}

// One AgentTree node → a LangChain agent with that node's model, instructions and tools, plus one
// delegate tool per child. Only the root's model is tagged as the answer, so only its tokens stream.
function buildAgent(node: AgentNode, depth: number, isRoot: boolean) {
  const tools: StructuredToolInterface[] = [];
  for (const name of node.tools) {
    const found = AVAILABLE_TOOLS[name];
    if (found) tools.push(found);
    else console.warn(`[execute] agent "${node.name}" lists unknown tool "${name}"; skipped`);
  }

  if (depth < MAX_DEPTH) {
    const used = new Set<string>();
    for (const child of node.children) tools.push(delegateTool(child, depth + 1, delegateToolName(child.name, used)));
  }

  return createAgent({
    model: getModel(node.model.provider, node.model.name || undefined, MAX_TOKENS.chat, isRoot ? [ANSWER_TAG] : []),
    tools,
    // The current date/time lets agents turn "tomorrow at 3pm" into the ISO times create_event needs.
    systemPrompt: `${node.instructions || `You are ${node.name}. ${node.description}`}\n\nCurrent date and time: ${new Date().toString()}`,
    middleware: [toolMonitoringMiddleware],
  });
}

// The runnable version of a saved workflow: the root agent (its sub-agents are reachable as tools).
export function buildTreeAgent(tree: AgentTree) {
  return buildAgent(tree.root, 0, true);
}
