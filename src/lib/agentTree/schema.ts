import { z } from "zod";
import { TOOL_NAMES } from "@/agent/tools/toolNames";

// One agent in the tree. `children` are its sub-agents, so the schema refers to itself; Zod 4 handles
// that recursion with a getter.
export const agentNodeSchema = z.object({
  id: z.string().min(1),
  type: z.enum(["agent", "subagent"]),
  name: z.string().min(1),
  description: z.string(),
  instructions: z.string(),
  model: z.object({
    provider: z.enum(["fireworks", "cerebras"]),
    name: z.string(),
  }),
  tools: z.array(z.enum(TOOL_NAMES)), // names from the tool registry; anything else is rejected
  get children() {
    return z.array(agentNodeSchema); // sub-agents
  },
  position: z.object({ x: z.number(), y: z.number() }).optional(),
});

export const agentTreeSchema = z.object({
  root: agentNodeSchema,
  version: z.literal(1),
});

export type AgentNode = z.infer<typeof agentNodeSchema>;
export type AgentTree = z.infer<typeof agentTreeSchema>;
