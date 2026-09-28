import { z } from "zod";
import { agentTreeSchema, type AgentTree } from "@/lib/agentTree/schema";

// Models often wrap JSON in ```json fences or add a sentence before/after it. Remove the fences, then keep
// only the text from the first "{" to the last "}".
export function stripJsonFences(text: string): string {
  const unfenced = text.replace(/```(?:json)?/gi, "").trim();
  const start = unfenced.indexOf("{");
  const end = unfenced.lastIndexOf("}");
  return start !== -1 && end > start ? unfenced.slice(start, end + 1) : unfenced;
}

// Tolerant parse of agent-written AgentTree JSON. On failure, returns an error text written for the agent,
// including Zod's list of what is wrong, so it can fix the file.
export function parseAgentTreeText(text: string): { tree: AgentTree } | { error: string } {
  let json: unknown;
  try {
    json = JSON.parse(stripJsonFences(text));
  } catch (error) {
    return { error: `The file is not valid JSON: ${(error as Error).message}` };
  }

  const parsed = agentTreeSchema.safeParse(json);
  if (!parsed.success) {
    return { error: `The tree does not match the AgentTree schema:\n${z.prettifyError(parsed.error)}` };
  }
  return { tree: parsed.data };
}
