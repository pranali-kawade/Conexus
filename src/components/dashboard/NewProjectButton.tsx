"use client";

import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { makeHttpRequest } from "@/helpers/makeHttpRequest";

export default function NewProjectButton() {
  const router = useRouter();

  async function handleClick() {
    try {
      const { id } = await makeHttpRequest<{ id: string }>("/api/projects", { method: "POST" });
      router.push(`/workflows/${id}`);
    } catch (error) {
      alert((error as Error).message);
    }
  }

  return (
    <Button onClick={handleClick}>
      <Plus />
      New Project
    </Button>
  );
}
