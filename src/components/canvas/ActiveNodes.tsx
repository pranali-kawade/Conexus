"use client";

import { createContext, useContext } from "react";
import { Loader2 } from "lucide-react";

// Ids of the canvas nodes that are running right now (from Socket.io `node-active` events). A context keeps
// this out of the nodes' saved `data`, so running a workflow never marks the canvas as unsaved.
export const ActiveNodesContext = createContext<ReadonlySet<string>>(new Set());

// Small spinning badge in a node's top-right corner while that node is running.
export function RunningBadge({ id }: { id: string }) {
  const active = useContext(ActiveNodesContext);
  if (!active.has(id)) return null;
  return (
    <span className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full border bg-background shadow">
      <Loader2 className="size-3.5 motion-safe:animate-spin text-primary" />
    </span>
  );
}
