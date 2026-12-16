import { Handle, Position, type NodeProps } from "@xyflow/react";
import { Wrench } from "lucide-react";
import { RunningBadge } from "@/components/canvas/ActiveNodes";
import { HANDLE, type ToolFlowNode } from "@/components/canvas/types";

export default function ToolNode({ id, data, selected }: NodeProps<ToolFlowNode>) {
  return (
    <div
      className={`canvas-role--tool relative flex items-center gap-2 rounded-lg border bg-card px-3 py-2 shadow-sm ${selected ? "ring-2 ring-primary" : ""}`}
    >
      <RunningBadge id={id} />
      <Handle type="target" position={Position.Top} id={HANDLE.in} />
      <span className="flex size-6 items-center justify-center rounded-md canvas-role-accent">
        <Wrench className="size-3.5" />
      </span>
      <div>
        <span className="rounded canvas-role-accent px-1.5 py-0.5 text-[10px] font-semibold tracking-wider">
          TOOL
        </span>
        <p className="mt-0.5 max-w-36 truncate text-sm font-medium" title={data.name}>{data.name}</p>
        {data.description && <p className="max-w-36 truncate text-xs text-muted-foreground" title={data.description}>{data.description}</p>}
      </div>
    </div>
  );
}
