"use client";

import { GitBranch, MessageSquare, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Canvas from "@/components/canvas/Canvas";
import ChatPanel from "@/components/chat/ChatPanel";
import ExecutionChat from "@/components/execution/ExecutionChat";
import ProjectNameInput from "@/components/workspace/ProjectNameInput";
import { makeHttpRequest } from "@/helpers/makeHttpRequest";
import { useProjectSocket } from "@/hooks/useProjectSocket";
import type { ModelDefaults } from "@/lib/agentTree/schema";
import type { ProjectDTO } from "@/services/ProjectService";

const MIN_WIDTH = 280;
const MAX_WIDTH = 700;

export default function Workspace({ projectId, modelDefaults, toolDescriptions }: { projectId: string; modelDefaults: ModelDefaults; toolDescriptions: Record<string, string> }) {
  const [project, setProject] = useState<ProjectDTO | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [width, setWidth] = useState(400);
  const [isDragging, setIsDragging] = useState(false);
  // Live events (to-dos, running nodes) for this project.
  const socket = useProjectSocket(projectId);
  const [tab, setTab] = useState<"editor" | "execution">("editor");
  const [showBuilder, setShowBuilder] = useState(true);
  const [hasOpenedExecution, setHasOpenedExecution] = useState(false);

  function openTab(next: "editor" | "execution") {
    setTab(next);
    if (next === "execution") setHasOpenedExecution(true);
  }

  useEffect(() => {
    makeHttpRequest<{ project: ProjectDTO }>(`/api/projects/${projectId}`)
      .then((data) => setProject(data.project))
      .catch((error: Error) => setLoadError(error.message));
  }, [projectId]);

  useEffect(() => {
    if (!socket) return;
    let active = true;
    function refreshTitle() {
      makeHttpRequest<{ project: ProjectDTO }>(`/api/projects/${projectId}`)
        .then(({ project: latest }) => {
          if (active) setProject((current) => current ? { ...current, name: latest.name } : latest);
        })
        .catch(() => {});
    }
    socket.on("tree-updated", refreshTitle);
    return () => {
      active = false;
      socket.off("tree-updated", refreshTitle);
    };
  }, [projectId, socket]);

  useEffect(() => {
    if (!isDragging) return;

    // Stop text from being highlighted while the mouse sweeps across the page.
    document.body.style.userSelect = "none";
    document.body.style.cursor = "col-resize";

    // The chat panel starts at the left edge, so the mouse x position is the new width.
    const onMouseMove = (e: MouseEvent) => {
      setWidth(Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, e.clientX)));
    };
    const onMouseUp = () => setIsDragging(false);

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    };
  }, [isDragging]);

  if (loadError) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <p className="text-muted-foreground">{loadError}</p>
      </div>
    );
  }

  // Render the workspace title in the shared header.
  const titleSlot = project ? document.getElementById("project-header-title") : null;

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] flex-col p-2 sm:p-3">
      {project && titleSlot && createPortal(
        <ProjectNameInput
          key={project.id}
          id={project.id}
          savedName={project.name}
          onSaved={(name) => setProject((current) => current && { ...current, name })}
        />,
        titleSlot,
      )}

      <div className="flex min-h-0 flex-1">
        <section
          className={`${showBuilder ? "flex" : "hidden"} conexus-workspace-panel min-h-0 w-full shrink-0 flex-col xl:flex xl:w-[var(--builder-width)]`}
          style={{ "--builder-width": `${width}px` } as React.CSSProperties}
        >
          <div className="flex h-11 shrink-0 items-center gap-2 conexus-panel-bar border-b px-4 text-sm font-semibold text-primary">
            <MessageSquare size={16} /> Workflow builder
          </div>
          <div className="min-h-0 flex-1"><ChatPanel projectId={projectId} socket={socket} /></div>
        </section>
        <div
          className={`mx-1 hidden w-1.5 shrink-0 cursor-col-resize rounded-full xl:block ${isDragging ? "bg-primary" : "bg-transparent hover:bg-[#9ab5a9]"}`}
          role="separator"
          tabIndex={0}
          aria-label="Builder panel width"
          aria-orientation="vertical"
          aria-valuemin={MIN_WIDTH}
          aria-valuemax={MAX_WIDTH}
          aria-valuenow={width}
          onMouseDown={() => setIsDragging(true)}
          onKeyDown={(event) => {
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
            event.preventDefault();
            const step = event.key === "ArrowLeft" ? -20 : 20;
            setWidth((current) => Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, current + step)));
          }}
        />
        <section className={`${showBuilder ? "hidden" : "flex"} conexus-workspace-panel conexus-canvas min-w-0 flex-1 flex-col xl:flex`}>
          <div className="flex h-11 shrink-0 items-center gap-1 border-b conexus-panel-bar px-3">
            {(["editor", "execution"] as const).map((t) => (
              <button
                key={t}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm ${tab === t ? "border border-[#8fb6aa] bg-[#cde8df] font-semibold text-primary" : "border border-[#b2c8bf] bg-card text-muted-foreground hover:text-foreground"}`}
                aria-pressed={tab === t}
                onClick={() => openTab(t)}
              >
                {t === "editor" ? <><GitBranch size={15} /> Visual Editor</> : <><Play size={15} /> Execution</>}
              </button>
            ))}
          </div>

          {/* Both tabs stay mounted once opened (hidden with CSS), so switching tabs keeps unsaved canvas
              edits and a running execution. */}
          <div className={tab === "editor" ? "min-h-0 flex-1" : "hidden"}>
            {project ? (
              <Canvas projectId={project.id} agentTree={project.agentTree} modelDefaults={modelDefaults} toolDescriptions={toolDescriptions} socket={socket} />
            ) : (
              <p className="p-4 text-sm text-muted-foreground">Loading canvas...</p>
            )}
          </div>
          {hasOpenedExecution && (
            <div className={tab === "execution" ? "min-h-0 flex-1" : "hidden"}>
              <ExecutionChat projectId={projectId} isActive={tab === "execution"} />
            </div>
          )}
        </section>
      </div>
      <div className="flex shrink-0 overflow-hidden rounded-lg border bg-[var(--whiteboard-paper)] xl:hidden">
        <button type="button" aria-pressed={showBuilder} className="flex-1 py-2 text-sm aria-pressed:bg-[#d9ede8] aria-pressed:font-semibold" onClick={() => setShowBuilder(true)}>
          Builder
        </button>
        <button type="button" aria-pressed={!showBuilder} className="flex-1 py-2 text-sm aria-pressed:bg-[#d9ede8] aria-pressed:font-semibold" onClick={() => setShowBuilder(false)}>
          Workflow
        </button>
      </div>
    </div>
  );
}
