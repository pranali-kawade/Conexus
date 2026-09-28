import type { NodeProps } from "@xyflow/react";
import type { SubAgentFlowNode } from "@/components/canvas/types";

export default function SubAgentNode({ data }: NodeProps<SubAgentFlowNode>) {
  return (
    <div className="w-48 rounded-lg border bg-card p-3 shadow-sm">
      <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">WORKER</p>
      <p className="mt-1 text-sm font-medium">{data.name}</p>
    </div>
  );
}
