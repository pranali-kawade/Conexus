import { z } from "zod";
import { TOOL_NAMES } from "@/agent/tools/toolNames";

export const modelSchema = z.object({ provider: z.enum(["fireworks", "cerebras"]), name: z.string() });
const toolSettingsSchema = z.object({ name: z.string().trim().min(1).max(100), description: z.string().max(2000), instructions: z.string().max(8000) });
export type ToolSettings = z.infer<typeof toolSettingsSchema>;
export type ModelChoice = z.infer<typeof modelSchema>;
export type ModelDefaults = { provider: ModelChoice["provider"]; names: Record<ModelChoice["provider"], string> };

// One agent in the tree. `children` are its sub-agents, so the schema refers to itself; Zod 4 handles
// that recursion with a getter.
export const agentNodeSchema = z.object({
  id: z.string().min(1),
  type: z.enum(["agent", "subagent"]),
  name: z.string().trim().min(1),
  description: z.string(),
  // Older workflows may have plain instructions. Add the heading without changing the text.
  instructions: z.string().transform((instructions) => {
    if (!instructions.trim() || /^# Role[ \t]*(?:\r?\n|$)/.test(instructions.trimStart())) return instructions;
    return `# Role\n\n${instructions}`;
  }),
  model: modelSchema,
  toolSettings: z.partialRecord(z.enum(TOOL_NAMES), toolSettingsSchema).optional(),
  tools: z.array(z.enum(TOOL_NAMES)), // names from the tool registry; anything else is rejected
  get children() {
    return z.array(agentNodeSchema); // sub-agents
  },
  position: z.object({ x: z.number(), y: z.number() }).optional(),
});

export const MAX_AGENT_DEPTH = 2;

export const agentTreeShape = z.object({
  root: agentNodeSchema,
  version: z.literal(1),
});

export const agentTreeSchema = agentTreeShape.superRefine(({ root }, ctx) => {
  function checkDepth(node: AgentNode, path: (string | number)[], depth: number) {
    if (depth === MAX_AGENT_DEPTH) {
      if (node.children.length) {
        ctx.addIssue({
          code: "custom",
          path: [...path, "children"],
          message: "Workflows support at most two levels of sub-agents below the root.",
        });
      }
      return;
    }
    node.children.forEach((child, index) => checkDepth(child, [...path, "children", index], depth + 1));
  }
  checkDepth(root, ["root"], 0);
});

export type AgentNode = z.infer<typeof agentNodeSchema>;
export type AgentTree = z.infer<typeof agentTreeSchema>;
