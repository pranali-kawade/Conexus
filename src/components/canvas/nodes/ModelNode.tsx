import { Handle, Position, type NodeProps } from "@xyflow/react";
import Image from "next/image";
import { Brain } from "lucide-react";
import { HANDLE, type ModelFlowNode } from "@/components/canvas/types";
import modelLogos from "./modelLogos.json";

// Model family logos from LobeHub's AI / LLM icon set. Unknown families use their serving provider.
const families: [RegExp, keyof typeof modelLogos][] = [
  [/^(glm|zai|z-ai)/, "zai"],
  [/^(gpt|o[134](?:-|$)|openai)/, "openai"],
  [/^qwen/, "qwen"],
  [/^deepseek/, "deepseek"],
  [/^(llama|meta-llama)/, "meta"],
  [/^(mistral|mixtral|ministral|codestral|devstral|magistral)/, "mistral"],
  [/^(kimi|moonshot)/, "moonshot"],
  [/^minimax/, "minimax"],
  [/^(gemma|gemini)/, "google"],
  [/^(nemotron|nvidia)/, "nvidia"],
  [/^claude/, "anthropic"],
];

export default function ModelNode({ data, selected }: NodeProps<ModelFlowNode>) {
  const modelId = data.resolvedName || data.name;
  const name = modelId?.split("/").pop() || "";
  const icon = modelLogos[families.find(([pattern]) => pattern.test(name.toLowerCase()))?.[1] ?? data.provider];
  return (
    <div
      title={modelId || `No model configured for ${data.provider}`}
      className={`canvas-role--model flex size-24 flex-col items-center justify-center gap-1 rounded-full border-2 border-[#8eb6aa] bg-card p-2 text-center shadow-sm ${selected ? "ring-2 ring-primary" : ""}`}
    >
      <Handle type="target" position={Position.Left} id={HANDLE.in} />
      {icon ? (
        <Image className="rounded-sm bg-white p-0.5" src={`data:image/svg+xml,${encodeURIComponent(icon)}`} alt="" width={20} height={20} unoptimized />
      ) : <Brain className="size-4 text-[var(--brand-orange-ink)]" />}
      <p className="line-clamp-2 break-words text-[10px] font-medium">{name || "Model not configured"}</p>
      <span className="rounded canvas-role-accent px-1 text-[9px] font-semibold">{data.provider}</span>
    </div>
  );
}
