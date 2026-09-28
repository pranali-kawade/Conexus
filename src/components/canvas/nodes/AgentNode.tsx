import { Handle, Position, type NodeProps } from "@xyflow/react";
import { HANDLE, type AgentFlowNode } from "@/components/canvas/types";

export default function AgentNode({ data }: NodeProps<AgentFlowNode>) {
  return (
    <div className="w-60 rounded-lg border bg-card p-3 shadow-sm">
      <Handle type="target" position={Position.Left} id={HANDLE.in} />
      <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">MANAGER CORE</p>
      <p className="mt-1 font-medium">{data.name}</p>
      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{data.description}</p>
      {/* Bottom: sub-agents and tools. Right: this agent's model. */}
      <Handle type="source" position={Position.Bottom} id={HANDLE.children} />
      <Handle type="source" position={Position.Right} id={HANDLE.model} />
    </div>
  );
}
