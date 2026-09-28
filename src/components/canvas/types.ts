import type { Node } from "@xyflow/react";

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
