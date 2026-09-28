export default async function WorkflowPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  return <h1 className="text-2xl font-semibold">Project: {projectId}</h1>;
}
