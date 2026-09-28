import type { Node } from "@xyflow/react";

// Handle ids, so edges can say exactly which connection point they use.
//   InputNode    source Right  "out"
//   AgentNode    target Left   "in", source Bottom "children", source Right "model"
//   SubAgentNode target Top    "in", source Bottom "children"
//   ModelNode    target Left   "in"
//   ToolNode     target Top    "in"
export const HANDLE = {
  in: "in",
  out: "out",
  children: "children",
  model: "model",
} as const;

// Data stored on each kind of canvas node. (React Flow requires `type` aliases here, not interfaces.)
export type InputNodeData = { label: string };
export type AgentNodeData = { name: string; description: string; instructions: string };
export type ModelNodeData = { provider: "fireworks" | "cerebras"; name: string };
export type ToolNodeData = { name: string };

// "inputNode" rather than "input", because "input" is one of React Flow's built-in node types.
export type InputFlowNode = Node<InputNodeData, "inputNode">;
export type AgentFlowNode = Node<AgentNodeData, "agent">;
export type SubAgentFlowNode = Node<AgentNodeData, "subagent">;
export type ModelFlowNode = Node<ModelNodeData, "model">;
export type ToolFlowNode = Node<ToolNodeData, "tool">;

export type FlowNode = InputFlowNode | AgentFlowNode | SubAgentFlowNode | ModelFlowNode | ToolFlowNode;
