import { Handle, Position, type NodeProps } from "@xyflow/react";
import { HANDLE, type ToolFlowNode } from "@/components/canvas/types";

export default function ToolNode({ data }: NodeProps<ToolFlowNode>) {
  return (
    <div className="rounded-lg border bg-card px-3 py-2 shadow-sm">
      <Handle type="target" position={Position.Top} id={HANDLE.in} />
      <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">TOOL</p>
      <p className="text-sm font-medium">{data.name}</p>
    </div>
  );
}
