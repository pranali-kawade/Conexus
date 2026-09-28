import NewProjectButton from "@/components/dashboard/NewProjectButton";
import ProjectList from "@/components/dashboard/ProjectList";

export default function DashboardPage() {
  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">My Projects</h1>
        <NewProjectButton />
      </div>
      <ProjectList />
    </div>
  );
}
