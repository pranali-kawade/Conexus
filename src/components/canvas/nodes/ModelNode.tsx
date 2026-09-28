import type { NodeProps } from "@xyflow/react";
import type { ModelFlowNode } from "@/components/canvas/types";

export default function ModelNode({ data }: NodeProps<ModelFlowNode>) {
  return (
    <div className="flex size-24 flex-col items-center justify-center rounded-full border bg-card p-2 text-center shadow-sm">
      <p className="line-clamp-2 break-all text-[11px] font-medium">{data.name || "default"}</p>
      <p className="text-[10px] text-muted-foreground">{data.provider}</p>
    </div>
  );
}
