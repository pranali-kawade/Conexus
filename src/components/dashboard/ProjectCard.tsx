import Link from "next/link";
import { Trash2 } from "lucide-react";
import { formatDate } from "@/helpers/formatDate";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type ProjectCardProps = {
  id: string;
  name: string;
  updatedAt: string;
  onDelete: () => void;
};

export default function ProjectCard({ id, name, updatedAt, onDelete }: ProjectCardProps) {
  return (
    // The delete button sits next to the link (not inside it), so clicking it doesn't open the project.
    <div className="group relative">
      <Link href={`/workflows/${id}`}>
        <Card className="transition-colors hover:bg-muted/50">
          <CardHeader>
            <CardTitle className="truncate pr-8">{name}</CardTitle>
            <CardDescription>Updated {formatDate(updatedAt)}</CardDescription>
          </CardHeader>
        </Card>
      </Link>
      <Button
        variant="ghost"
        size="icon"
        className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
        aria-label={`Delete ${name}`}
        title="Delete project"
        onClick={onDelete}
      >
        <Trash2 />
      </Button>
    </div>
  );
}
