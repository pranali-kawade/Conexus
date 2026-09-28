import { Handle, Position, type NodeProps } from "@xyflow/react";
import { MessageSquare } from "lucide-react";
import { HANDLE, type InputFlowNode } from "@/components/canvas/types";

export default function InputNode({ data }: NodeProps<InputFlowNode>) {
  return (
    <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm shadow-sm">
      <MessageSquare className="size-4" />
      <span>{data.label}</span>
      <Handle type="source" position={Position.Right} id={HANDLE.out} />
    </div>
  );
}
