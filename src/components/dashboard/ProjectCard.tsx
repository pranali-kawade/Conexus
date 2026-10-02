import Link from "next/link";
import { Trash2 } from "lucide-react";
import { formatDate } from "@/helpers/formatDate";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type ProjectCardProps = {
  id: string;
  name: string;
  updatedAt: string;
  onDelete: () => void;
};

export default function ProjectCard({ id, name, updatedAt, onDelete }: ProjectCardProps) {
  return (
    <Card className="relative transition-colors hover:bg-muted/50">
      <CardHeader>
        <CardTitle className="truncate">
          {/* after:absolute after:inset-0 stretches the link over the whole card, so any click opens it. */}
          <Link href={`/workflows/${id}`} className="after:absolute after:inset-0">
            {name}
          </Link>
        </CardTitle>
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
