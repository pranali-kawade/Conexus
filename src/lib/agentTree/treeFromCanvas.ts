import type { Edge } from "@xyflow/react";
import { isToolName, type ToolName } from "@/agent/tools/toolNames";
import type { FlowNode } from "@/components/canvas/types";
import type { AgentNode, AgentTree } from "@/lib/agentTree/schema";

// Used when an agent has no model node connected: the provider's default model from env.
const DEFAULT_MODEL: AgentNode["model"] = { provider: "fireworks", name: "" };

// Rebuilds the nested AgentTree from the flat canvas (the reverse of buildNodes/buildEdges).
// Starts at the agent connected to the chat input and follows edges downwards. Nodes that aren't
// connected to that tree are left out. Throws an Error with a user-readable message if there is no root.
export function treeFromCanvas(nodes: FlowNode[], edges: Edge[]): AgentTree {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const input = nodes.find((n) => n.type === "inputNode");
  const rootEdge = input && edges.find((e) => e.source === input.id);
  if (!rootEdge) {
    throw new Error("Connect the chat input to an agent before saving.");
  }

  const visited = new Set<string>();

  function build(id: string): AgentNode {
    const node = byId.get(id);
    if (!node || (node.type !== "agent" && node.type !== "subagent")) {
      throw new Error("The chat input must be connected to an agent.");
    }
    visited.add(id);

    let model = DEFAULT_MODEL;
    const tools: ToolName[] = [];
    const children: AgentNode[] = [];

    for (const e of edges.filter((edge) => edge.source === id)) {
      const target = byId.get(e.target);
      if (!target || visited.has(target.id)) continue;
      if (target.type === "model") {
        model = { provider: target.data.provider, name: target.data.name };
      } else if (target.type === "tool") {
        if (!isToolName(target.data.name)) throw new Error(`"${target.data.name}" is not a registered tool.`);
        tools.push(target.data.name);
      } else if (target.type === "agent" || target.type === "subagent") {
        children.push(build(target.id));
      }
    }

    return {
      id: node.id,
      type: node.type,
      name: node.data.name,
      description: node.data.description,
      instructions: node.data.instructions,
      model,
      tools,
      children,
      position: { x: Math.round(node.position.x), y: Math.round(node.position.y) },
    };
  }

  return { root: build(rootEdge.target), version: 1 };
}
