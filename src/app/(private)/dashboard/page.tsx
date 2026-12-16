import { getWorkflowModelDefaults } from "@/lib/llm/factory";
import NewProjectButton from "@/components/dashboard/NewProjectButton";
import ProjectList from "@/components/dashboard/ProjectList";

export default function DashboardPage() {
  return (
    <div className="mx-auto w-full max-w-[88rem] flex-1 px-5 py-7 sm:px-9 sm:py-10">
      <div className="mb-7 flex flex-wrap items-center justify-between gap-5">
        <div>
          <h1 className="font-serif text-4xl tracking-tight sm:text-5xl">My Projects</h1>
          <p className="mt-2 text-left text-sm italic text-muted-foreground">Open a workflow to edit its agents or run it again.</p>
        </div>
        <NewProjectButton />
      </div>
      <ProjectList modelDefaults={getWorkflowModelDefaults()} />
    </div>
  );
}
