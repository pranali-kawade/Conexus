"use client";

import { Background, Controls, MiniMap, ReactFlow, type Edge, type Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";

// Hard-coded for now; nodes come from the saved AgentTree in Week 8.
const initialNodes: Node[] = [
  { id: "input", position: { x: 0, y: 150 }, data: { label: "Chat input" } },
  { id: "manager", position: { x: 250, y: 150 }, data: { label: "Manager agent" } },
  { id: "worker", position: { x: 250, y: 320 }, data: { label: "Worker agent" } },
];

const initialEdges: Edge[] = [
  { id: "input-manager", source: "input", target: "manager" },
  { id: "manager-worker", source: "manager", target: "worker" },
];

export default function Canvas() {
  return (
    <div className="h-full w-full">
      <ReactFlow defaultNodes={initialNodes} defaultEdges={initialEdges} fitView>
        <Background />
        <Controls />
        <MiniMap />
      </ReactFlow>
    </div>
  );
}
