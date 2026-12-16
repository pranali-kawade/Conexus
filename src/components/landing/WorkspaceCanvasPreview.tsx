"use client";

import { WorkflowPreview } from "@/components/canvas/Canvas";
import type { AgentNode, AgentTree, ModelDefaults } from "@/lib/agentTree/schema";

const model: AgentNode["model"] = { provider: "fireworks", name: "accounts/fireworks/models/glm-5p3-flash" };
const root: AgentNode = {
  id: "sample-coordinator", type: "agent", name: "Research Coordinator",
  description: "Delegate research and combine findings.",
  instructions: "", model, tools: [],
  children: [
    {
      id: "sample-researcher", type: "subagent", name: "Web Researcher",
      description: "", instructions: "", model, tools: ["web_search"], children: [],
    },
    {
      id: "sample-writer", type: "subagent", name: "Brief Writer",
      description: "", instructions: "", model, tools: [], children: [],
    },
  ],
};

const tree: AgentTree = { version: 1, root };
const modelDefaults: ModelDefaults = { provider: "fireworks", names: { fireworks: model.name, cerebras: "" } };

export default function WorkspaceCanvasPreview() {
  return (
    <div className="workspace-preview-screen">
      <div className="workspace-preview-toolbar"><span>Visual Editor</span><span>Sample workflow</span></div>
      <div aria-hidden="true" inert className="conexus-canvas workspace-preview-flow">
        <WorkflowPreview agentTree={tree} modelDefaults={modelDefaults} />
      </div>
    </div>
  );
}
