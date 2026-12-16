"use client";

import type { ModelDefaults } from "@/lib/agentTree/schema";
import { useEffect } from "react";
import { toast } from "react-toastify";
import ProjectCard from "@/components/dashboard/ProjectCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { deleteProject, fetchProjects } from "@/store/slices/projectSlice";

const PAGE_SIZE = 12;

export default function ProjectList({ modelDefaults }: { modelDefaults: ModelDefaults }) {
  const dispatch = useAppDispatch();
  const { items, isPending, error, hasMore } = useAppSelector((state) => state.projects);

  useEffect(() => {
    dispatch(fetchProjects({ skip: 0, limit: PAGE_SIZE }));
  }, [dispatch]);

  async function handleDelete(id: string, name: string) {
    if (!window.confirm(`Delete "${name}"? Its workflow, chat history and uploaded files will be removed.`)) return;
    try {
      await dispatch(deleteProject(id)).unwrap();
      toast.success(`Deleted "${name}"`);
    } catch (error) {
      toast.error((error as Error).message);
    }
  }

  return (
    <div>
      {error && <p className="mb-4 text-sm text-destructive">{error}</p>}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((project) => (
          <ProjectCard
            key={project.id}
            id={project.id}
            name={project.name}
            updatedAt={project.updatedAt}
            agentTree={project.agentTree}
            modelDefaults={modelDefaults}
            onDelete={() => handleDelete(project.id, project.name)}
          />
        ))}
        {isPending &&
          Array.from({ length: 4 }, (_, i) => <Skeleton key={`skeleton-${i}`} className="h-[19rem] rounded-xl" />)}
      </div>

      {!isPending && items.length === 0 && !error && (
        <p className="text-sm text-muted-foreground">No projects yet. Create your first one.</p>
      )}

      {hasMore && (
        <div className="mt-6 flex justify-center">
          <Button
            variant="outline"
            disabled={isPending}
            onClick={() => dispatch(fetchProjects({ skip: items.length, limit: PAGE_SIZE }))}
          >
            Load more
          </Button>
        </div>
      )}
    </div>
  );
}
