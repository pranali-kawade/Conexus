"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { useAppDispatch } from "@/store/hooks";
import { createProject } from "@/store/slices/projectSlice";

export default function NewProjectButton() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [isCreating, setIsCreating] = useState(false);

  async function handleClick() {
    // The button is disabled while this runs, so a double-click can't create two projects.
    setIsCreating(true);
    try {
      const { id } = await dispatch(createProject()).unwrap();
      router.push(`/workflows/${id}`);
    } catch (error) {
      toast.error((error as Error).message);
      setIsCreating(false);
    }
  }

  return (
    <Button onClick={handleClick} disabled={isCreating}>
      {isCreating ? <Loader2 className="animate-spin" /> : <Plus />}
      New Project
    </Button>
  );
}
