import { Handle, Position, type NodeProps } from "@xyflow/react";
import { MessageSquare } from "lucide-react";
import { HANDLE, type InputFlowNode } from "@/components/canvas/types";

export default function InputNode({ data, selected }: NodeProps<InputFlowNode>) {
  return (
    <div
      className={`canvas-role--input flex items-center gap-2 rounded-full border bg-card px-4 py-2 text-sm shadow-sm ${selected ? "ring-2 ring-primary" : ""}`}
    >
      <span className="flex size-6 items-center justify-center rounded-full canvas-role-accent">
        <MessageSquare className="size-3.5" />
      </span>
      <span className="font-medium">{data.label}</span>
      <Handle type="source" position={Position.Right} id={HANDLE.out} />
    </div>
  );
}
