"use client";

import { useState } from "react";
import { toast } from "react-toastify";
import { useAppDispatch } from "@/store/hooks";
import { updateProjectName } from "@/store/slices/projectSlice";

type Props = { id: string; savedName: string; onSaved: (name: string) => void };

export default function ProjectNameInput({ id, savedName, onSaved }: Props) {
  const dispatch = useAppDispatch();
  const [name, setName] = useState(savedName);

  async function save() {
    const trimmed = name.trim();
    // Skip the request when nothing changed or the field is empty (and put the old name back).
    if (!trimmed || trimmed === savedName) {
      setName(savedName);
      return;
    }
    try {
      const project = await dispatch(updateProjectName({ id, name: trimmed })).unwrap();
      onSaved(project.name);
      setName(project.name);
    } catch (error) {
      toast.error((error as Error).message);
      setName(savedName);
    }
  }

  return (
    <input
      className="w-72 rounded-md bg-transparent px-2 py-1 font-medium outline-none hover:bg-muted focus:bg-muted"
      value={name}
      onChange={(e) => setName(e.target.value)}
      onBlur={save}
      onKeyDown={(e) => {
        // Enter just blurs the input; the blur handler does the saving, so it runs only once.
        if (e.key === "Enter") e.currentTarget.blur();
      }}
      aria-label="Project name"
    />
  );
}
