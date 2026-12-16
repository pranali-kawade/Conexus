import type { Edge, XYPosition } from "@xyflow/react";
import { HANDLE, type FlowNode } from "@/components/canvas/types";
import { agentTreeShape, type AgentNode, type AgentTree, type ModelDefaults } from "@/lib/agentTree/schema";

// Sizes used by the automatic layout (roughly the rendered node sizes plus spacing).
const AGENT_WIDTH = 240;
const MODEL_GAP = 60; // space between an agent and its model on the right
const MODEL_WIDTH = 100;
const OWN_WIDTH = AGENT_WIDTH + MODEL_GAP + MODEL_WIDTH + 60; // agent + model + gap to the next subtree
const TOOL_WIDTH = 200;
const TOOLS_ROW_Y = 150; // tools sit this far below their agent
const CHILDREN_Y_WITH_TOOLS = 290;
const CHILDREN_Y_NO_TOOLS = 170;

// Ids of the extra nodes drawn for each agent. They aren't in the tree, so they are derived from the agent id.
export const INPUT_NODE_ID = "input";
export const modelNodeId = (agentId: string) => `${agentId}__model`;
export const toolNodeId = (agentId: string, tool: string) => `${agentId}__tool__${tool}`;

// Horizontal space a whole subtree needs, so sibling subtrees never overlap.
function subtreeWidth(agent: AgentNode): number {
  const childrenWidth = agent.children.reduce((sum, child) => sum + subtreeWidth(child), 0);
  return Math.max(OWN_WIDTH, agent.tools.length * TOOL_WIDTH, childrenWidth);
}

// Adds one agent, its model, its tools, then its children (recursively) to `nodes`.
// A saved position is used as-is; otherwise the agent is centred on `centerX` at height `top`.
function place(agent: AgentNode, centerX: number, top: number, nodes: FlowNode[]): void {
  const pos: XYPosition = agent.position ?? { x: centerX - AGENT_WIDTH / 2, y: top };
  const data = { name: agent.name, description: agent.description, instructions: agent.instructions };
  nodes.push(
    agent.type === "agent"
      ? { id: agent.id, type: "agent", position: pos, data }
      : { id: agent.id, type: "subagent", position: pos, data }
  );

  nodes.push({
    id: modelNodeId(agent.id),
    type: "model",
    position: { x: pos.x + AGENT_WIDTH + MODEL_GAP, y: pos.y },
    data: { provider: agent.model.provider, name: agent.model.name },
  });

  // Tools: one row under the agent, centred on it. (A tool listed twice is drawn once; node ids must be unique.)
  const tools = [...new Set(agent.tools)];
  const toolsStartX = pos.x + AGENT_WIDTH / 2 - (tools.length * TOOL_WIDTH) / 2;
  tools.forEach((tool, i) => {
    nodes.push({
      id: toolNodeId(agent.id, tool),
      type: "tool",
      position: { x: toolsStartX + i * TOOL_WIDTH, y: pos.y + TOOLS_ROW_Y },
      data: { tool, name: tool, description: "", instructions: "", ...agent.toolSettings?.[tool] },
    });
  });

  // Children: spread horizontally under the parent, each getting as much width as its own subtree.
  const childTop = pos.y + (agent.tools.length > 0 ? CHILDREN_Y_WITH_TOOLS : CHILDREN_Y_NO_TOOLS);
  const totalWidth = agent.children.reduce((sum, child) => sum + subtreeWidth(child), 0);
  let left = pos.x + AGENT_WIDTH / 2 - totalWidth / 2;
  for (const child of agent.children) {
    const width = subtreeWidth(child);
    place(child, left + width / 2, childTop, nodes);
    left += width;
  }
}

// AgentTree (nested JSON) → flat list of React Flow nodes: the chat input, then every agent with its
// model and tools.
export function buildNodes(tree: AgentTree): FlowNode[] {
  const nodes: FlowNode[] = [];
  place(tree.root, 0, 0, nodes);

  const rootPos = nodes[0].position;
  nodes.unshift({
    id: INPUT_NODE_ID,
    type: "inputNode",
    position: { x: rootPos.x - 260, y: rootPos.y + 20 },
    data: { label: "Chat input" },
  });
  return nodes;
}

function edge(source: string, sourceHandle: string, target: string): Edge {
  return { id: `${source}->${target}`, source, sourceHandle, target, targetHandle: HANDLE.in };
}

// Edges for one agent: to its model, to each of its tools, to each child (then recurse into the child).
function connect(agent: AgentNode, edges: Edge[]): void {
  // A manager's model hangs off its Right handle; a worker only has a Bottom source handle.
  const modelHandle = agent.type === "agent" ? HANDLE.model : HANDLE.children;
  edges.push(edge(agent.id, modelHandle, modelNodeId(agent.id)));

  for (const tool of new Set(agent.tools)) {
    edges.push(edge(agent.id, HANDLE.children, toolNodeId(agent.id, tool)));
  }
  for (const child of agent.children) {
    edges.push(edge(agent.id, HANDLE.children, child.id)); // parent Bottom → child Top
    connect(child, edges);
  }
}

// autoConnect: the edges that go with buildNodes(tree) — Input → root, parent → each child,
// each agent → its model, each agent → each of its tools.
export function buildEdges(tree: AgentTree): Edge[] {
  const edges: Edge[] = [edge(INPUT_NODE_ID, HANDLE.out, tree.root.id)];
  connect(tree.root, edges);
  return edges;
}

// Turns the project's saved agentTree (from the DB) into the canvas. With no tree (or one that no longer
// matches the schema), the canvas starts with just the chat input node.
export function applyDBNodes(agentTree: unknown): { nodes: FlowNode[]; edges: Edge[] } {
  const parsed = agentTreeShape.safeParse(agentTree);
  if (!parsed.success) {
    return {
      nodes: [{ id: INPUT_NODE_ID, type: "inputNode", position: { x: 0, y: 0 }, data: { label: "Chat input" } }],
      edges: [],
    };
  }
  return { nodes: buildNodes(parsed.data), edges: buildEdges(parsed.data) };
}

export function withModelNames(nodes: FlowNode[], defaults: ModelDefaults): FlowNode[] {
  return nodes.map((node) => node.type === "model"
    ? { ...node, data: { ...node.data, resolvedName: node.data.name || defaults.names[node.data.provider] } }
    : node);
}
