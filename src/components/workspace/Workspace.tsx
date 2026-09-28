"use client";

import { useEffect, useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ProjectNameInput from "@/components/workspace/ProjectNameInput";
import { makeHttpRequest } from "@/helpers/makeHttpRequest";
import type { ProjectDTO } from "@/services/ProjectService";

const MIN_WIDTH = 280;
const MAX_WIDTH = 700;

export default function Workspace({ projectId }: { projectId: string }) {
  const [project, setProject] = useState<ProjectDTO | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [width, setWidth] = useState(400);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    makeHttpRequest<{ project: ProjectDTO }>(`/api/projects/${projectId}`)
      .then((data) => setProject(data.project))
      .catch((error: Error) => setLoadError(error.message));
  }, [projectId]);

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

  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col">
      <div className="flex h-12 shrink-0 items-center border-b px-4">
        {project ? (
          <ProjectNameInput
            id={project.id}
            savedName={project.name}
            onSaved={(name) => setProject({ ...project, name })}
          />
        ) : (
          <span className="px-2 text-muted-foreground">Loading...</span>
        )}
      </div>

      <div className="flex min-h-0 flex-1">
        <section className="flex shrink-0 flex-col" style={{ width }}>
          <div className="flex-1 p-4">
            <p className="text-sm text-muted-foreground">Chat</p>
          </div>
          <form className="flex gap-2 border-t p-3" onSubmit={(e) => e.preventDefault()}>
            <Input placeholder="Describe what you need..." />
            <Button type="submit" size="icon" aria-label="Send">
              <Send />
            </Button>
          </form>
        </section>
        <div
          className={`w-1 shrink-0 cursor-col-resize ${isDragging ? "bg-primary" : "bg-border hover:bg-primary/50"}`}
          onMouseDown={() => setIsDragging(true)}
        />
        <section className="flex-1 bg-muted/30 p-4">
          <p className="text-sm text-muted-foreground">Canvas</p>
        </section>
      </div>
    </div>
  );
}
