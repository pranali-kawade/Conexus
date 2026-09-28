"use client";

import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  useEdgesState,
  useNodesState,
  type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import AgentNode from "@/components/canvas/nodes/AgentNode";
import InputNode from "@/components/canvas/nodes/InputNode";
import ModelNode from "@/components/canvas/nodes/ModelNode";
import SubAgentNode from "@/components/canvas/nodes/SubAgentNode";
import ToolNode from "@/components/canvas/nodes/ToolNode";
import { HANDLE, type FlowNode } from "@/components/canvas/types";

// Maps each node `type` to the component that draws it. Defined outside the component so React Flow
// doesn't see a "new" object on every render.
const nodeTypes = {
  inputNode: InputNode,
  agent: AgentNode,
  subagent: SubAgentNode,
  model: ModelNode,
  tool: ToolNode,
};

// Hard-coded for now; nodes come from the saved AgentTree in Week 8.
const initialNodes: FlowNode[] = [
  { id: "input", type: "inputNode", position: { x: 0, y: 150 }, data: { label: "Chat input" } },
  {
    id: "manager",
    type: "agent",
    position: { x: 220, y: 120 },
    data: { name: "Manager", description: "Plans the work and delegates to workers", instructions: "" },
  },
  { id: "model", type: "model", position: { x: 560, y: 110 }, data: { provider: "fireworks", name: "" } },
  { id: "worker", type: "subagent", position: { x: 240, y: 320 }, data: { name: "Researcher", description: "", instructions: "" } },
  { id: "tool", type: "tool", position: { x: 260, y: 480 }, data: { name: "web_search" } },
];

const initialEdges: Edge[] = [
  { id: "input-manager", source: "input", sourceHandle: HANDLE.out, target: "manager", targetHandle: HANDLE.in },
  { id: "manager-model", source: "manager", sourceHandle: HANDLE.model, target: "model", targetHandle: HANDLE.in },
  { id: "manager-worker", source: "manager", sourceHandle: HANDLE.children, target: "worker", targetHandle: HANDLE.in },
  { id: "worker-tool", source: "worker", sourceHandle: HANDLE.children, target: "tool", targetHandle: HANDLE.in },
];

export default function Canvas() {
  // Controlled flow: we own the nodes/edges state. onNodesChange applies React Flow's changes
  // (drag = position change, select, remove) to that state. Positions are saved to the DB in Week 8.
  const [nodes, , onNodesChange] = useNodesState<FlowNode>(initialNodes);
  const [edges, , onEdgesChange] = useEdgesState<Edge>(initialEdges);

  return (
    <div className="h-full w-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        fitView
      >
        <Background />
        <Controls />
        <MiniMap />
      </ReactFlow>
    </div>
  );
}
