import { Handle, Position, type NodeProps } from "@xyflow/react";
import { Bot } from "lucide-react";
import { RunningBadge } from "@/components/canvas/ActiveNodes";
import { HANDLE, type AgentFlowNode } from "@/components/canvas/types";

export default function AgentNode({ id, data, selected }: NodeProps<AgentFlowNode>) {
  return (
    <div
      className={`relative w-60 rounded-lg border-2 border-violet-200 bg-card p-3 shadow-sm ${selected ? "ring-2 ring-primary" : ""}`}
    >
      <RunningBadge id={id} />
      <Handle type="target" position={Position.Left} id={HANDLE.in} />
      <div className="flex items-center gap-2">
        <span className="flex size-7 items-center justify-center rounded-md bg-violet-100 text-violet-700">
          <Bot className="size-4" />
        </span>
        <span className="rounded bg-violet-100 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-violet-700">
          MANAGER CORE
        </span>
      </div>
      <p className="mt-2 font-medium">{data.name}</p>
      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{data.description}</p>
      {/* Bottom: sub-agents and tools. Right: this agent's model. */}
      <Handle type="source" position={Position.Bottom} id={HANDLE.children} />
      <Handle type="source" position={Position.Right} id={HANDLE.model} />
    </div>
  );
}
