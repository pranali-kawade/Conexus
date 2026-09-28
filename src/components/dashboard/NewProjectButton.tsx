"use client";

import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NewProjectButton() {
  const router = useRouter();

  async function handleClick() {
    const res = await fetch("/api/projects", { method: "POST" });
    const data: { id?: string; error?: string } = await res.json();
    if (!res.ok || !data.id) {
      alert(data.error ?? "Could not create project");
      return;
    }
    router.push(`/workflows/${data.id}`);
  }

  return (
    <Button onClick={handleClick}>
      <Plus />
      New Project
    </Button>
  );
}
