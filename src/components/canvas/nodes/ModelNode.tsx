import { Handle, Position, type NodeProps } from "@xyflow/react";
import { Brain } from "lucide-react";
import { HANDLE, type ModelFlowNode } from "@/components/canvas/types";

export default function ModelNode({ data, selected }: NodeProps<ModelFlowNode>) {
  return (
    <div
      className={`flex size-24 flex-col items-center justify-center gap-0.5 rounded-full border-2 border-amber-200 bg-card p-2 text-center shadow-sm ${selected ? "ring-2 ring-primary" : ""}`}
    >
      <Handle type="target" position={Position.Left} id={HANDLE.in} />
      <Brain className="size-4 text-amber-600" />
      <p className="line-clamp-2 break-all text-[10px] font-medium">{data.name || "default"}</p>
      <span className="rounded bg-amber-100 px-1 text-[9px] font-semibold text-amber-700">{data.provider}</span>
    </div>
  );
}
