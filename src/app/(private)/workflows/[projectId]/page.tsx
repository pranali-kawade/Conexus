import { TOOL_REGISTRY } from "@/agent/tools/registry";
import { getWorkflowModelDefaults } from "@/lib/llm/factory";
import StoreProvider from "@/store/StoreProvider";
import Workspace from "@/components/workspace/Workspace";

export default async function WorkflowPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const toolDescriptions = Object.fromEntries(Object.entries(TOOL_REGISTRY).map(([key, tool]) => [key, tool.description]));
  return (
    <StoreProvider key={projectId}>
      <Workspace projectId={projectId} modelDefaults={getWorkflowModelDefaults()} toolDescriptions={toolDescriptions} />
    </StoreProvider>
  );
}
