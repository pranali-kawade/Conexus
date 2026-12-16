import type { Edge } from "@xyflow/react";
import { isToolName, type ToolName } from "@/agent/tools/toolNames";
import type { FlowNode } from "@/components/canvas/types";
import type { AgentNode, AgentTree, ModelChoice } from "@/lib/agentTree/schema";

// Rebuilds the nested AgentTree from the flat canvas (the reverse of buildNodes/buildEdges).
// Starts at the agent connected to the chat input and follows edges downwards. Nodes that aren't
// connected to that tree are left out. Throws an Error with a user-readable message if there is no root.
export function treeFromCanvas(nodes: FlowNode[], edges: Edge[], defaultModel: ModelChoice): AgentTree {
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

    let model = defaultModel;
    const toolSettings: NonNullable<AgentNode["toolSettings"]> = {};
    const tools: ToolName[] = [];
    const children: AgentNode[] = [];

    for (const e of edges.filter((edge) => edge.source === id)) {
      const target = byId.get(e.target);
      if (!target || visited.has(target.id)) continue;
      if (target.type === "model") {
        model = { provider: target.data.provider, name: target.data.name };
      } else if (target.type === "tool") {
        const { tool, name, description, instructions } = target.data;
        if (!isToolName(tool)) throw new Error(`"${tool}" is not a registered tool.`);
        if (tools.includes(tool)) throw new Error(`Connect only one ${tool} tool to ${node.data.name}.`);
        tools.push(tool);
        if (name !== tool || description || instructions) toolSettings[tool] = { name, description, instructions };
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
      ...(Object.keys(toolSettings).length ? { toolSettings } : {}),
      children,
      position: { x: Math.round(node.position.x), y: Math.round(node.position.y) },
    };
  }

  return { root: build(rootEdge.target), version: 1 };
}
