"use client";

import { useState } from "react";
import { useAppDispatch } from "@/store/hooks";
import { updateProjectName } from "@/store/slices/projectSlice";

type Props = { id: string; savedName: string; onSaved: (name: string) => void };

export default function ProjectNameInput({ id, savedName, onSaved }: Props) {
  const dispatch = useAppDispatch();
  const [draft, setDraft] = useState<string | null>(null);

  async function save() {
    if (draft === null) return;
    const trimmed = draft.trim();
    // Skip the request when nothing changed or the field is empty (and put the old name back).
    if (!trimmed || trimmed === savedName) {
      setDraft(null);
      return;
    }
    try {
      const project = await dispatch(updateProjectName({ id, name: trimmed })).unwrap();
      onSaved(project.name);
      setDraft(null);
    } catch (error) {
      alert((error as Error).message);
      setDraft(null);
    }
  }

  return (
    <input
      className="block w-72 max-w-full truncate bg-transparent py-1 text-sm font-semibold text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      value={draft ?? savedName}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={save}
      onKeyDown={(e) => {
        // Enter just blurs the input; the blur handler does the saving, so it runs only once.
        if (e.key === "Enter") e.currentTarget.blur();
      }}
      aria-label="Project name"
    />
  );
}
