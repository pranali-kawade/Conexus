"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  addEdge,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
  type EdgeChange,
  type NodeChange,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Loader2, PanelRightClose, PanelRightOpen, Save } from "lucide-react";
import { toast } from "react-toastify";
import { ActiveNodesContext } from "@/components/canvas/ActiveNodes";
import AgentNode from "@/components/canvas/nodes/AgentNode";
import InputNode from "@/components/canvas/nodes/InputNode";
import ModelNode from "@/components/canvas/nodes/ModelNode";
import SubAgentNode from "@/components/canvas/nodes/SubAgentNode";
import ToolNode from "@/components/canvas/nodes/ToolNode";
import RightPanel from "@/components/canvas/RightPanel";
import { HANDLE, type FlowNode } from "@/components/canvas/types";
import { applyDBNodes, modelNodeId, withModelNames } from "@/components/canvas/utils/buildNodes";
import { getCenteredRandomPosition } from "@/components/canvas/utils/position";
import { Button } from "@/components/ui/button";
import { makeHttpRequest } from "@/helpers/makeHttpRequest";
import type { ProjectSocket } from "@/hooks/useProjectSocket";
import type { ProjectDTO } from "@/services/ProjectService";
import { isValidConnection } from "@/lib/agentTree/isValidConnection";
import type { ModelDefaults } from "@/lib/agentTree/schema";
import { treeFromCanvas } from "@/lib/agentTree/treeFromCanvas";

// Maps each node `type` to the component that draws it. Defined outside the component so React Flow
// doesn't see a "new" object on every render.
const nodeTypes = {
  inputNode: InputNode,
  agent: AgentNode,
  subagent: SubAgentNode,
  model: ModelNode,
  tool: ToolNode,
};

const newId = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`;

type Props = { projectId: string; agentTree: unknown; modelDefaults: ModelDefaults; toolDescriptions: Record<string, string>; socket: ProjectSocket | null };

export function WorkflowPreview({ agentTree, modelDefaults }: Pick<Props, "agentTree" | "modelDefaults">) {
  const { nodes, edges } = applyDBNodes(agentTree);
  if (!edges.length) {
    return <div className="grid h-full place-items-center text-xs text-muted-foreground">No workflow yet</div>;
  }
  return (
    <ReactFlow<FlowNode>
      nodes={withModelNames(nodes, modelDefaults)}
      edges={edges}
      nodeTypes={nodeTypes}
      fitView
      fitViewOptions={{ padding: 0.18, maxZoom: 0.55, minZoom: 0.01 }}
      minZoom={0.01}
      nodesDraggable={false}
      nodesConnectable={false}
      elementsSelectable={false}
      panOnDrag={false}
      zoomOnScroll={false}
      zoomOnPinch={false}
      zoomOnDoubleClick={false}
      disableKeyboardA11y
    >
      <Background variant={BackgroundVariant.Dots} gap={22} size={1.25} color="var(--whiteboard-dot)" />
    </ReactFlow>
  );
}

function CanvasEditor({ projectId, agentTree, modelDefaults, toolDescriptions, socket }: Props) {
  // Build the canvas from the saved tree once, on page load.
  const [initial] = useState(() => applyDBNodes(agentTree));
  // React Flow reports edits. This component owns the nodes and edges.
  const [nodes, setNodes, onNodesChange] = useNodesState<FlowNode>(initial.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(initial.edges);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  // True when the canvas has changes that aren't saved yet (shown as a dot on the Save button).
  const [isDirty, setIsDirty] = useState(false);
  const [hasBuilderUpdate, setHasBuilderUpdate] = useState(false);
  const [isLoadingUpdate, setIsLoadingUpdate] = useState(false);
  const editVersion = useRef(0);
  const savedVersion = useRef(0);
  const saving = useRef(false);
  const flowRef = useRef<HTMLDivElement>(null);
  const { screenToFlowPosition, fitView } = useReactFlow();
  // Nodes running right now in the Execution tab (shown with a spinner badge).
  const [activeIds, setActiveIds] = useState<ReadonlySet<string>>(new Set());

  const loadTree = useCallback((tree: unknown) => {
    const next = applyDBNodes(tree);
    setNodes(next.nodes);
    setEdges(next.edges);
    savedVersion.current = editVersion.current;
    setIsDirty(false);
    setHasBuilderUpdate(false);
    requestAnimationFrame(() => fitView());
  }, [setNodes, setEdges, fitView]);

  useEffect(() => {
    if (!socket) return;
    let requestId = 0;
    let disposed = false;
    const onActive = ({ nodeId }: { nodeId: string }) => setActiveIds((ids) => new Set(ids).add(nodeId));
    const onToolEnd = ({ nodeId }: { nodeId?: string }) => {
      if (!nodeId) return;
      setActiveIds((ids) => {
        const next = new Set(ids);
        next.delete(nodeId);
        return next;
      });
    };
    const onRunDone = () => setActiveIds(new Set());

    // The agent builder saved a new tree (save_agent_tree): load it and redraw the canvas.
    const onTreeUpdated = () => {
      const id = ++requestId;
      makeHttpRequest<{ project: ProjectDTO }>(`/api/projects/${projectId}`)
        .then(({ project }) => {
          if (disposed || id !== requestId) return;
          if (saving.current || editVersion.current !== savedVersion.current) {
            setHasBuilderUpdate(true);
            return;
          }
          loadTree(project.agentTree);
          toast.info("The agent builder updated this workflow");
        })
        .catch((error: Error) => {
          if (!disposed && id === requestId) toast.error(`Could not reload the workflow: ${error.message}`);
        });
    };

    socket.on("node-active", onActive);
    socket.on("tool-end", onToolEnd);
    socket.on("run-done", onRunDone);
    socket.on("tree-updated", onTreeUpdated);
    return () => {
      disposed = true;
      socket.off("node-active", onActive);
      socket.off("tool-end", onToolEnd);
      socket.off("run-done", onRunDone);
      socket.off("tree-updated", onTreeUpdated);
    };
  }, [socket, projectId, loadTree]);

  const selected = nodes.find((node) => node.selected && node.type !== "inputNode") ?? null;
  const displayNodes = withModelNames(nodes, modelDefaults);

  // Selection and size measurements do not count as edits.
  const isEdit = (change: NodeChange | EdgeChange) => change.type !== "select" && change.type !== "dimensions";

  function markDirty() {
    editVersion.current++;
    setIsDirty(true);
  }

  function handleNodesChange(changes: NodeChange<FlowNode>[]) {
    onNodesChange(changes);
    if (changes.some(isEdit)) markDirty();
  }

  function handleEdgesChange(changes: EdgeChange[]) {
    onEdgesChange(changes);
    if (changes.some(isEdit)) markDirty();
  }

  function handleConnect(connection: Connection) {
    setEdges((eds) => addEdge(connection, eds));
    markDirty();
  }

  function newPosition() {
    return flowRef.current ? getCenteredRandomPosition(screenToFlowPosition, flowRef.current) : { x: 0, y: 0 };
  }

  function addAgent(type: "agent" | "subagent", data: { name: string; description: string; instructions: string }) {
    const node: FlowNode =
      type === "agent"
        ? { id: newId("agent"), type: "agent", position: newPosition(), selected: true, data }
        : { id: newId("subagent"), type: "subagent", position: newPosition(), selected: true, data };
    // Every new agent starts with a model so it can run once connected to the workflow.
    const modelId = modelNodeId(node.id);
    setNodes((nds) => [...nds.map((item) => ({ ...item, selected: false })), node, {
      id: modelId, type: "model",
      position: { x: node.position.x + 300, y: node.position.y },
      data: { provider: modelDefaults.provider, name: "" },
    }]);
    setEdges((current) => [...current, {
      id: `${node.id}->${modelId}`, source: node.id, target: modelId,
      sourceHandle: type === "agent" ? HANDLE.model : HANDLE.children, targetHandle: HANDLE.in,
    }]);
    markDirty();
  }

  function addTool(name: string) {
    setNodes((nds) => [...nds, { id: newId("tool"), type: "tool", position: newPosition(), data: { tool: name, name, description: "", instructions: "" } }]);
    markDirty();
  }

  function updateNode(updated: FlowNode) {
    setNodes((current) => current.map((node) => node.id === updated.id ? updated : node));
    markDirty();
  }

  async function loadBuilderUpdate() {
    setIsLoadingUpdate(true);
    const version = editVersion.current;
    try {
      const { project } = await makeHttpRequest<{ project: ProjectDTO }>(`/api/projects/${projectId}`);
      if (editVersion.current === version) loadTree(project.agentTree);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setIsLoadingUpdate(false);
    }
  }

  async function save() {
    if (saving.current || hasBuilderUpdate) return;
    saving.current = true;
    setIsSaving(true);
    const version = editVersion.current;
    try {
      const tree = treeFromCanvas(nodes, edges, { provider: modelDefaults.provider, name: "" });
      await makeHttpRequest(`/api/projects/${projectId}/tree`, { method: "PUT", body: tree });
      savedVersion.current = version;
      setIsDirty(editVersion.current !== version);
      toast.success("Workflow saved");
    } catch (error) {
      // For a 400 this is Zod's message, e.g. which field of the tree is invalid.
      toast.error((error as Error).message);
    } finally {
      saving.current = false;
      setIsSaving(false);
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-10 shrink-0 items-center justify-end gap-2 border-b bg-[var(--whiteboard-paper)] px-2">
        <Button size="sm" className="conexus-action relative" onClick={save} disabled={isSaving || hasBuilderUpdate}>
          {isSaving ? <Loader2 className="animate-spin" /> : <Save />}
          Save
          {isDirty && (
            <span
              className="absolute -top-1 -right-1 size-2.5 rounded-full border-2 border-background bg-amber-400"
              title="Unsaved changes"
            />
          )}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsPanelOpen((open) => !open)}
          aria-expanded={isPanelOpen}
          aria-label={isPanelOpen ? "Hide workflow settings" : "Show workflow settings"}
        >
          {isPanelOpen ? <PanelRightClose /> : <PanelRightOpen />}
        </Button>
      </div>

      {hasBuilderUpdate && (
        <div className="flex flex-wrap items-center gap-2 border-b bg-background p-2 text-sm">
          <p className="min-w-44 flex-1">
            The builder saved an update. Load it to replace your draft, or keep your canvas and save it when ready.
          </p>
          <Button size="sm" variant="outline" disabled={isSaving || isLoadingUpdate} onClick={() => setHasBuilderUpdate(false)}>Keep canvas</Button>
          <Button size="sm" disabled={isSaving || isLoadingUpdate} onClick={loadBuilderUpdate}>{isLoadingUpdate ? "Loading…" : "Load update"}</Button>
        </div>
      )}
      <div className="flex min-h-0 flex-1">
        <div ref={flowRef} className="min-w-0 flex-1">
          <ActiveNodesContext.Provider value={activeIds}>
            <ReactFlow
              className="conexus-whiteboard"
              nodes={displayNodes}
              onPaneClick={() => setIsPanelOpen(true)}
              onNodeClick={(_, node) => { if (node.type !== "inputNode") setIsPanelOpen(true); }}
              edges={edges}
              onNodesChange={handleNodesChange}
              onEdgesChange={handleEdgesChange}
              onConnect={handleConnect}
              isValidConnection={(connection) => isValidConnection(connection, nodes, edges)}
              nodeTypes={nodeTypes}
              fitView
            >
              <Background variant={BackgroundVariant.Dots} gap={22} size={1.25} color="var(--whiteboard-dot)" />
              <Controls />
              <MiniMap
                pannable
                zoomable
                ariaLabel="Workflow whiteboard overview"
                bgColor="var(--whiteboard-paper)"
                nodeColor="#93b4a7"
                maskColor="rgba(23, 45, 46, 0.08)"
                maskStrokeColor="#6b9184"
              />
            </ReactFlow>
          </ActiveNodesContext.Provider>
        </div>
        {isPanelOpen && (
          <RightPanel
            key={selected?.id ?? "library"}
            selected={selected}
            onAddAgent={addAgent}
            onAddTool={addTool}
            onUpdateNode={updateNode}
            onSave={() => {
              // Save only includes the part of the canvas reachable from the chat input.
              const connected = new Set(nodes.filter((node) => node.type === "inputNode").map((node) => node.id));
              let added = true;
              while (added) {
                added = false;
                for (const edge of edges) {
                  if (connected.has(edge.source) && !connected.has(edge.target)) {
                    connected.add(edge.target);
                    added = true;
                  }
                }
              }
              if (selected && !connected.has(selected.id)) {
                toast.error("Connect this node to the workflow before saving.");
                return;
              }
              void save();
            }}
            saveDisabled={isSaving || hasBuilderUpdate}
            isDirty={isDirty}
            isSaving={isSaving}
            modelDefaults={modelDefaults}
            toolDescriptions={toolDescriptions}
          />
        )}
      </div>
    </div>
  );
}

// useReactFlow() only works inside a ReactFlowProvider, so the editor is wrapped in one.
export default function Canvas({ projectId, agentTree, modelDefaults, toolDescriptions, socket }: Props) {
  return (
    <ReactFlowProvider>
      <CanvasEditor projectId={projectId} agentTree={agentTree} modelDefaults={modelDefaults} toolDescriptions={toolDescriptions} socket={socket} />
    </ReactFlowProvider>
  );
}
