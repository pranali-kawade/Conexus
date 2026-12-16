import { Handle, Position, type NodeProps } from "@xyflow/react";
import { Users } from "lucide-react";
import { RunningBadge } from "@/components/canvas/ActiveNodes";
import { HANDLE, type SubAgentFlowNode } from "@/components/canvas/types";

export default function SubAgentNode({ id, data, selected }: NodeProps<SubAgentFlowNode>) {
  return (
    <div className={`canvas-role--worker relative w-48 rounded-lg border bg-card p-3 shadow-sm ${selected ? "ring-2 ring-primary" : ""}`}>
      <RunningBadge id={id} />
      <Handle type="target" position={Position.Top} id={HANDLE.in} />
      <div className="flex items-center gap-2">
        <span className="flex size-6 items-center justify-center rounded-md canvas-role-accent">
          <Users className="size-3.5" />
        </span>
        <span className="rounded canvas-role-accent px-1.5 py-0.5 text-[10px] font-semibold tracking-wider">
          SUB-AGENT
        </span>
      </div>
      <p className="mt-2 text-sm font-medium">{data.name}</p>
      {/* Bottom: this worker's model, tools and (nested) sub-agents. */}
      <Handle type="source" position={Position.Bottom} id={HANDLE.children} />
    </div>
  );
}
