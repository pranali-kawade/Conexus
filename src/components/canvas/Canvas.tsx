"use client";

import { useEffect, useRef, useState } from "react";
import {
  addEdge,
  Background,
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
import type { AgentFlowNode, AgentNodeData, FlowNode, SubAgentFlowNode } from "@/components/canvas/types";
import { applyDBNodes } from "@/components/canvas/utils/buildNodes";
import { getCenteredRandomPosition } from "@/components/canvas/utils/position";
import { Button } from "@/components/ui/button";
import { makeHttpRequest } from "@/helpers/makeHttpRequest";
import type { ProjectSocket } from "@/hooks/useProjectSocket";
import type { ProjectDTO } from "@/services/ProjectService";
import { isValidConnection } from "@/lib/agentTree/isValidConnection";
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

type Props = { projectId: string; agentTree: unknown; socket: ProjectSocket | null };

function CanvasEditor({ projectId, agentTree, socket }: Props) {
  // Build the canvas from the saved tree once, on page load.
  const [initial] = useState(() => applyDBNodes(agentTree));
  // Controlled flow: we own the nodes/edges state. onNodesChange applies React Flow's changes
  // (drag = position change, select, remove) to that state.
  const [nodes, setNodes, onNodesChange] = useNodesState<FlowNode>(initial.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(initial.edges);
  const [isPanelOpen, setIsPanelOpen] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  // True when the canvas has changes that aren't saved yet (shown as a dot on the Save button).
  const [isDirty, setIsDirty] = useState(false);
  const flowRef = useRef<HTMLDivElement>(null);
  const { screenToFlowPosition, fitView } = useReactFlow();
  // Nodes running right now in the Execution tab (shown with a spinner badge).
  const [activeIds, setActiveIds] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    if (!socket) return;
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
      makeHttpRequest<{ project: ProjectDTO }>(`/api/projects/${projectId}`)
        .then(({ project }) => {
          const next = applyDBNodes(project.agentTree);
          setNodes(next.nodes);
          setEdges(next.edges);
          setIsDirty(false);
          requestAnimationFrame(() => fitView());
          toast.info("The agent builder updated this workflow");
        })
        .catch((error: unknown) => {
          console.error("[canvas] reload after tree-updated failed:", error);
          toast.error("Couldn't show the updated workflow. Please reload the page.");
        });
    };

    socket.on("node-active", onActive);
    socket.on("tool-end", onToolEnd);
    socket.on("run-done", onRunDone);
    socket.on("tree-updated", onTreeUpdated);
    return () => {
      socket.off("node-active", onActive);
      socket.off("tool-end", onToolEnd);
      socket.off("run-done", onRunDone);
      socket.off("tree-updated", onTreeUpdated);
    };
  }, [socket, projectId, setNodes, setEdges, fitView]);

  // The agent/sub-agent currently selected on the canvas, shown in the right panel's settings form.
  const selectedAgent =
    nodes.find(
      (n): n is AgentFlowNode | SubAgentFlowNode => !!n.selected && (n.type === "agent" || n.type === "subagent")
    ) ?? null;

  // Selecting a node or React Flow measuring its size isn't an edit; everything else (move, remove,
  // add) makes the tree unsaved. We never autosave: the user clicks Save.
  const isEdit = (change: NodeChange | EdgeChange) => change.type !== "select" && change.type !== "dimensions";

  function handleNodesChange(changes: NodeChange<FlowNode>[]) {
    onNodesChange(changes);
    if (changes.some(isEdit)) setIsDirty(true);
  }

  function handleEdgesChange(changes: EdgeChange[]) {
    onEdgesChange(changes);
    if (changes.some(isEdit)) setIsDirty(true);
  }

  function handleConnect(connection: Connection) {
    setEdges((eds) => addEdge(connection, eds));
    setIsDirty(true);
  }

  function newPosition() {
    return flowRef.current ? getCenteredRandomPosition(screenToFlowPosition, flowRef.current) : { x: 0, y: 0 };
  }

  function addAgent(type: "agent" | "subagent") {
    const data = { name: type === "agent" ? "New agent" : "New worker", description: "", instructions: "" };
    const node: FlowNode =
      type === "agent"
        ? { id: newId("agent"), type: "agent", position: newPosition(), data }
        : { id: newId("subagent"), type: "subagent", position: newPosition(), data };
    setNodes((nds) => [...nds, node]);
    setIsDirty(true);
  }

  function addTool(name: string) {
    setNodes((nds) => [...nds, { id: newId("tool"), type: "tool", position: newPosition(), data: { name } }]);
    setIsDirty(true);
  }

  function updateAgent(id: string, patch: Partial<AgentNodeData>) {
    setNodes((nds) =>
      nds.map((n) =>
        n.id === id && (n.type === "agent" || n.type === "subagent") ? { ...n, data: { ...n.data, ...patch } } : n
      )
    );
    setIsDirty(true);
  }

  async function save() {
    setIsSaving(true);
    try {
      const tree = treeFromCanvas(nodes, edges);
      await makeHttpRequest(`/api/projects/${projectId}/tree`, { method: "PUT", body: tree });
      setIsDirty(false);
      toast.success("Workflow saved");
    } catch (error) {
      // For a 400 this is Zod's message, e.g. which field of the tree is invalid.
      toast.error((error as Error).message);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-10 shrink-0 items-center justify-end gap-2 border-b bg-background px-2">
        <Button variant="destructive" size="sm" className="relative" onClick={save} disabled={isSaving}>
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
          aria-label={isPanelOpen ? "Hide panel" : "Show panel"}
        >
          {isPanelOpen ? <PanelRightClose /> : <PanelRightOpen />}
        </Button>
      </div>

      <div className="flex min-h-0 flex-1">
        <div ref={flowRef} className="min-w-0 flex-1">
          <ActiveNodesContext.Provider value={activeIds}>
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={handleNodesChange}
              onEdgesChange={handleEdgesChange}
              onConnect={handleConnect}
              isValidConnection={(connection) => isValidConnection(connection, nodes, edges)}
              nodeTypes={nodeTypes}
              fitView
            >
              <Background />
              <Controls />
              <MiniMap />
            </ReactFlow>
          </ActiveNodesContext.Provider>
        </div>
        {isPanelOpen && (
          <RightPanel selected={selectedAgent} onAddAgent={addAgent} onAddTool={addTool} onUpdateAgent={updateAgent} />
        )}
      </div>
    </div>
  );
}

// useReactFlow() only works inside a ReactFlowProvider, so the editor is wrapped in one.
export default function Canvas({ projectId, agentTree, socket }: Props) {
  return (
    <ReactFlowProvider>
      <CanvasEditor projectId={projectId} agentTree={agentTree} socket={socket} />
    </ReactFlowProvider>
  );
}
