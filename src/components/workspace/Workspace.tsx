"use client";

export default function Workspace({ projectId }: { projectId: string }) {
  return (
    <div className="flex h-[calc(100vh-3.5rem)]">
      <section className="w-[400px] border-r p-4">
        <p className="text-sm text-muted-foreground">Chat</p>
      </section>
      <section className="flex-1 bg-muted/30 p-4">
        <p className="text-sm text-muted-foreground">Canvas for {projectId}</p>
      </section>
    </div>
  );
}
