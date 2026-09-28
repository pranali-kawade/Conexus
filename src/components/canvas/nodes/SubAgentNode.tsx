import { Handle, Position, type NodeProps } from "@xyflow/react";
import { HANDLE, type SubAgentFlowNode } from "@/components/canvas/types";

export default function SubAgentNode({ data }: NodeProps<SubAgentFlowNode>) {
  return (
    <div className="w-48 rounded-lg border bg-card p-3 shadow-sm">
      <Handle type="target" position={Position.Top} id={HANDLE.in} />
      <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">WORKER</p>
      <p className="mt-1 text-sm font-medium">{data.name}</p>
      {/* Bottom: this worker's model, tools and (nested) sub-agents. */}
      <Handle type="source" position={Position.Bottom} id={HANDLE.children} />
    </div>
  );
}
