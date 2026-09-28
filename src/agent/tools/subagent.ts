import { tool, type StructuredToolInterface } from "@langchain/core/tools";
import { createAgent } from "langchain";
import { z } from "zod";
import { appendFileTool, globFilesTool, grepFilesTool, readFileTool, writeFileTool } from "@/agent/tools/fs";
import { getSmallModel } from "@/lib/llm/factory";
import { stripThinking } from "@/lib/sanitize";

const MAX_DEPTH = 2;

// Appended to every sub-agent's instructions: the full result goes into a file, and the reply is just the
// file name. This keeps long results out of the builder's context until it chooses to read them.
function outputRules(fileName: string): string {
  return `\n\nOUTPUT RULES (mandatory):
1. Write your complete result to the file "${fileName}" with write_file.
2. Then reply with exactly one line and nothing else: DONE: ${fileName}`;
}

export const FS_TOOLS: StructuredToolInterface[] = [writeFileTool, readFileTool, appendFileTool, globFilesTool, grepFilesTool];

// Runs a fresh agent that knows only `instructions` and has only the file tools, gives it `task`, and
// returns its final answer. The current nesting depth travels in the run config; past depth 2 we refuse,
// so agents can't spawn agents forever.
export const spawnSubagentTool = tool(
  async ({ name, instructions, task }, config) => {
    const depth = typeof config.configurable?.subagentDepth === "number" ? config.configurable.subagentDepth : 0;
    if (depth >= MAX_DEPTH) {
      return `Error: maximum sub-agent depth (${MAX_DEPTH}) reached. Do this task yourself.`;
    }

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "helper";
    const fileName = `subagents/${slug}-${Date.now()}.md`;

    try {
      const agent = createAgent({
        model: getSmallModel(),
        tools: FS_TOOLS,
        systemPrompt: instructions + outputRules(fileName),
        name,
      });
      const result = await agent.invoke(
        { messages: [{ role: "user", content: task }] },
        { ...config, recursionLimit: 25, configurable: { ...config.configurable, subagentDepth: depth + 1 } }
      );
      const last = result.messages[result.messages.length - 1];
      return stripThinking(last?.text ?? "") || "The sub-agent finished without an answer.";
    } catch (error) {
      return `Error: sub-agent "${name}" failed: ${(error as Error).message}`;
    }
  },
  {
    name: "spawn_subagent",
    description:
      "Delegate a focused task to a new helper agent. Give it a name, its own system instructions, and the task. " +
      "It can only use the project's file tools. It writes its result to a file and returns 'DONE: <filename>'; " +
      "then read that file with read_file.",
    schema: z.object({
      name: z.string().describe("Short name for the helper, e.g. researcher"),
      instructions: z.string().describe("System prompt for the helper: its role, goal and output format"),
      task: z.string().describe("The concrete task to do now"),
    }),
  }
);
