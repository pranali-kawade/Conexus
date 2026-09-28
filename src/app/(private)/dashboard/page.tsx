import { Plus } from "lucide-react";
import ProjectCard from "@/components/dashboard/ProjectCard";
import { Button } from "@/components/ui/button";

const projects = [
  { id: "1", name: "Invoice Mailer", updatedAt: "2026-09-28T10:00:00.000Z" },
  { id: "2", name: "Meeting Scheduler", updatedAt: "2026-09-27T15:30:00.000Z" },
  { id: "3", name: "PDF Q&A Bot", updatedAt: "2026-09-25T09:10:00.000Z" },
  { id: "4", name: "Sales Sheet Logger", updatedAt: "2026-09-20T18:45:00.000Z" },
];

export default function DashboardPage() {
  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">My Projects</h1>
        <Button>
          <Plus />
          New Project
        </Button>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {projects.map((project) => (
          <ProjectCard key={project.id} {...project} />
        ))}
      </div>
    </div>
  );
}
