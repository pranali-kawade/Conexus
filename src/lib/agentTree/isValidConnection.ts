import type { Connection, Edge } from "@xyflow/react";
import type { FlowNode } from "@/components/canvas/types";

type NodeType = FlowNode["type"];

// Which node types each type may connect to (source → target). Anything not listed is rejected,
// e.g. Input → Model, or anything starting from a Tool or a Model.
const ALLOWED: Partial<Record<NodeType, NodeType[]>> = {
  inputNode: ["agent"],
  agent: ["subagent", "model", "tool"],
  subagent: ["model", "tool"],
};

// True if `from` can already reach `to` by following edges, i.e. adding to → from would close a loop.
function reaches(from: string, to: string, edges: Edge[]): boolean {
  const stack = [from];
  const visited = new Set<string>();
  while (stack.length > 0) {
    const id = stack.pop() as string;
    if (id === to) return true;
    if (visited.has(id)) continue;
    visited.add(id);
    for (const e of edges) if (e.source === id) stack.push(e.target);
  }
  return false;
}

// Passed to <ReactFlow isValidConnection>. Runs while the user drags a new edge; returning false
// stops the edge from being created.
export function isValidConnection(connection: Connection | Edge, nodes: FlowNode[], edges: Edge[]): boolean {
  const source = nodes.find((n) => n.id === connection.source);
  const target = nodes.find((n) => n.id === connection.target);
  if (!source || !target || source.id === target.id) return false;

  // 1. Node-type rules.
  if (!ALLOWED[source.type]?.includes(target.type)) return false;

  // 2. It must stay a tree: every node has at most one parent...
  if (edges.some((e) => e.target === target.id)) return false;
  // ...an agent has at most one model, and the chat input feeds exactly one root agent.
  const typeOf = (id: string) => nodes.find((n) => n.id === id)?.type;
  if (target.type === "model" && edges.some((e) => e.source === source.id && typeOf(e.target) === "model")) {
    return false;
  }
  if (source.type === "inputNode" && edges.some((e) => e.source === source.id)) return false;

  // 3. No cycles: the new edge source → target is a loop if target can already reach source.
  if (reaches(target.id, source.id, edges)) return false;

  return true;
}
