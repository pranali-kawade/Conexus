import Link from "next/link";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type ProjectCardProps = {
  id: string;
  name: string;
  updatedAt: string;
};

export default function ProjectCard({ id, name, updatedAt }: ProjectCardProps) {
  return (
    <Link href={`/workflows/${id}`}>
      <Card className="transition-colors hover:bg-muted/50">
        <CardHeader>
          <CardTitle className="truncate">{name}</CardTitle>
          <CardDescription>{updatedAt}</CardDescription>
        </CardHeader>
      </Card>
    </Link>
  );
}
