"use client";

import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function Workspace({ projectId }: { projectId: string }) {
  return (
    <div className="flex h-[calc(100vh-3.5rem)]">
      <section className="flex w-[400px] flex-col border-r">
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
      <section className="flex-1 bg-muted/30 p-4">
        <p className="text-sm text-muted-foreground">Canvas for {projectId}</p>
      </section>
    </div>
  );
}
