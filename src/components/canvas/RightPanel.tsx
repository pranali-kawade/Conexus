"use client";

import { useState } from "react";
import { Bot, Search, Users, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AgentFlowNode, AgentNodeData, SubAgentFlowNode } from "@/components/canvas/types";

// Static for now; Week 11 reads this list from the tool registry.
const TOOL_NAMES = [
  "search_memory",
  "chat_pdf",
  "read_image",
  "web_search",
  "send_email",
  "create_event",
  "sheet_insert_row",
  "sheet_read_rows",
  "write_file",
  "read_file",
  "append_file",
  "glob_files",
  "grep_files",
];

type Props = {
  selected: AgentFlowNode | SubAgentFlowNode | null;
  onAddAgent: (type: "agent" | "subagent") => void;
  onAddTool: (name: string) => void;
  onUpdateAgent: (id: string, patch: Partial<AgentNodeData>) => void;
};

export default function RightPanel({ selected, onAddAgent, onAddTool, onUpdateAgent }: Props) {
  const [query, setQuery] = useState("");
  const tools = TOOL_NAMES.filter((name) => name.includes(query.trim().toLowerCase()));

  return (
    <aside className="flex w-72 shrink-0 flex-col gap-5 overflow-y-auto border-l bg-background p-4">
      <section>
        <h3 className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground">NODES</h3>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" size="sm" onClick={() => onAddAgent("agent")}>
            <Bot /> Agent
          </Button>
          <Button variant="outline" size="sm" onClick={() => onAddAgent("subagent")}>
            <Users /> SubAgent
          </Button>
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground">TOOLS</h3>
        <div className="relative mb-2">
          <Search className="absolute top-2.5 left-2 size-4 text-muted-foreground" />
          <Input className="pl-8" placeholder="Search tools" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <ul className="space-y-1">
          {tools.map((name) => (
            <li key={name}>
              <button
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
                onClick={() => onAddTool(name)}
                title="Add to canvas"
              >
                <Wrench className="size-3.5 text-emerald-600" />
                {name}
              </button>
            </li>
          ))}
          {tools.length === 0 && <li className="px-2 text-sm text-muted-foreground">No tools match.</li>}
        </ul>
      </section>

      {selected && (
        <section>
          <h3 className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground">AGENT SETTINGS</h3>
          <div className="space-y-3">
            <label className="block text-sm">
              Name
              <Input
                className="mt-1"
                value={selected.data.name}
                onChange={(e) => onUpdateAgent(selected.id, { name: e.target.value })}
              />
            </label>
            <label className="block text-sm">
              Description
              <Input
                className="mt-1"
                value={selected.data.description}
                onChange={(e) => onUpdateAgent(selected.id, { description: e.target.value })}
              />
            </label>
            <label className="block text-sm">
              Instructions
              <textarea
                className="mt-1 h-40 w-full rounded-md border bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                value={selected.data.instructions}
                onChange={(e) => onUpdateAgent(selected.id, { instructions: e.target.value })}
              />
            </label>
          </div>
        </section>
      )}
    </aside>
  );
}
