import { WorkflowPreview } from "@/components/canvas/Canvas";
import type { ModelDefaults } from "@/lib/agentTree/schema";
import Link from "next/link";
import { ArrowUpRight, Trash2 } from "lucide-react";
import { formatDate } from "@/helpers/formatDate";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type ProjectCardProps = {
  id: string;
  name: string;
  updatedAt: string;
  agentTree: unknown;
  modelDefaults: ModelDefaults;
  onDelete: () => void;
};

export default function ProjectCard({ id, name, updatedAt, agentTree, modelDefaults, onDelete }: ProjectCardProps) {
  return (
    <Card className="group relative h-[19rem] gap-0 overflow-hidden conexus-project-card rounded-xl py-0 shadow-none transition-colors">
      <div aria-hidden="true" inert className="conexus-canvas pointer-events-none min-h-0 flex-1 border-b">
        <WorkflowPreview agentTree={agentTree} modelDefaults={modelDefaults} />
      </div>
      <CardHeader className="h-25 shrink-0 py-4">
        <CardTitle className="line-clamp-2 text-[1.08rem] group-hover:text-primary">
          {/* after:absolute after:inset-0 stretches the link over the whole card, so any click opens it. */}
          <Link href={`/workflows/${id}`} className="after:absolute after:inset-0 after:z-[5]">
            {name}
          </Link>
        </CardTitle>
        <ArrowUpRight aria-hidden="true" size={16} className="absolute right-6 bottom-4 text-[#a32c28]" />
        <CardDescription>Updated {formatDate(updatedAt)}</CardDescription>
        {/* CardAction = shadcn's top-right slot of the header. z-10 keeps the button above the stretched link. */}
        <CardAction>
          <Button
            variant="ghost"
            size="icon-sm"
            className="relative z-10 text-muted-foreground hover:text-destructive"
            aria-label={`Delete ${name}`}
            title="Delete project"
            onClick={onDelete}
          >
            <Trash2 />
          </Button>
        </CardAction>
      </CardHeader>
    </Card>
  );
}
