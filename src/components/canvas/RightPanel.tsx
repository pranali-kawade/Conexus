"use client";

import { useState } from "react";
import { Bot, Maximize2, Minimize2, Search, Users, Wrench } from "lucide-react";
import { Dialog } from "radix-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TOOL_NAMES } from "@/agent/tools/toolNames";
import type { FlowNode } from "@/components/canvas/types";

import type { ModelDefaults } from "@/lib/agentTree/schema";

type AgentType = "agent" | "subagent";
type AgentDraft = { name: string; description: string; instructions: string };

type Props = {
  selected: FlowNode | null;
  modelDefaults: ModelDefaults;
  toolDescriptions: Record<string, string>;
  onAddAgent: (type: AgentType, data: AgentDraft) => void;
  onSave: () => void;
  saveDisabled: boolean;
  isDirty: boolean;
  isSaving: boolean;
  onAddTool: (name: string) => void;
  onUpdateNode: (node: FlowNode) => void;
};

export default function RightPanel({ selected, onAddAgent, onAddTool, onUpdateNode, onSave, saveDisabled, isDirty, isSaving, modelDefaults, toolDescriptions }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [creating, setCreating] = useState<AgentType | null>(null);
  const [draft, setDraft] = useState<AgentDraft>({ name: "", description: "", instructions: "" });
  const [query, setQuery] = useState("");
  const tools = TOOL_NAMES.filter((name) => name.includes(query.trim().toLowerCase()));

  function updateSettings(key: "description" | "instructions", value: string) {
    if (!selected) return;
    if (selected.type === "tool") {
      onUpdateNode({ ...selected, data: { ...selected.data, [key]: value } });
    } else if (selected.type === "agent" || selected.type === "subagent") {
      onUpdateNode({ ...selected, data: { ...selected.data, [key]: value } });
    }
  }

  const title = creating ? (creating === "agent" ? "New Agent" : "New Sub-agent") : selected ? "Customize" : "Add to Workflow";
  const saveButton = selected && (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" disabled={saveDisabled} onClick={onSave}>
        {isSaving ? "Saving…" : "Save"}
      </Button>
      <span role="status" className="inline-flex items-center gap-1.5 text-left text-xs text-muted-foreground">
        {isDirty && (
          <>
            <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-amber-400" />
            Unsaved changes
          </>
        )}
      </span>
    </div>
  );

  function startCreating(type: AgentType) {
    setDraft({ name: "", description: "", instructions: "" });
    setCreating(type);
  }

  const settings = (
    <>
      {selected && (selected.type === "agent" || selected.type === "subagent" || selected.type === "tool") && (
        <section>
          <h3 className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground">{selected.type === "tool" ? "Tool settings" : "Agent settings"}</h3>
          {selected.type === "tool" && <p className="mb-3 text-xs text-muted-foreground">Registered tool · {selected.data.tool}</p>}
          <div className="space-y-3">
            <div className="text-left text-sm">
              <h4 className="font-bold">Name</h4>
              <p className="mt-1 wrap-anywhere">{selected.data.name}</p>
            </div>
            <label className="block text-left text-sm">
              <span className="block font-bold">Description</span>
              <Input
                className="mt-1"
                placeholder={selected.type === "tool" ? toolDescriptions[selected.data.tool] : undefined}
                value={selected.data.description}
                onChange={(e) => updateSettings("description", e.target.value)}
              />
            </label>
            <label className="block text-left text-sm">
              <span className="block font-bold">
                {selected.type === "tool" ? "Tool Instructions" : "System Prompt"}
              </span>
              <textarea
                className={`mt-1 w-full resize-y rounded-md border bg-transparent px-3 py-2 text-justify text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50 ${expanded ? "h-72" : "h-40"}`}
                placeholder={selected.type === "tool" ? undefined : "# Role\nDescribe what this agent does."}
                value={selected.data.instructions}
                onChange={(e) => updateSettings("instructions", e.target.value)}
              />
            </label>
          </div>
        </section>
      )}
      {selected?.type === "model" && (
        <section className="space-y-3">
          <h3 className="text-sm font-semibold">Model settings</h3>
          <label className="block text-sm">
            Provider
            <select className="mt-1 w-full rounded-md border bg-background p-2"
              value={selected.data.provider}
              onChange={(event) => onUpdateNode({
                ...selected,
                data: { provider: event.target.value === "fireworks" ? "fireworks" : "cerebras", name: "" },
              })}>
              <option value="fireworks">Fireworks</option>
              <option value="cerebras">Cerebras</option>
            </select>
          </label>
          <label className="block text-sm">
            Model ID
            <Input className="mt-1" value={selected.data.name} placeholder={modelDefaults.names[selected.data.provider] || "Enter a model ID"}
              onChange={(event) => onUpdateNode({ ...selected, data: { ...selected.data, name: event.target.value } })} />
          </label>
        </section>
      )}
      {creating && (
        <section>
          <form className="space-y-3" onSubmit={(event) => {
            event.preventDefault();
            if (!draft.name.trim()) return;
            onAddAgent(creating, { ...draft, name: draft.name.trim() });
            setCreating(null);
          }}>
            <label className="block text-left text-sm">
              <span className="block font-bold">Name</span>
              <Input className="mt-1" required value={draft.name}
                onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
            </label>
            <label className="block text-left text-sm">
              <span className="block font-bold">Description</span>
              <Input className="mt-1" value={draft.description}
                onChange={(event) => setDraft({ ...draft, description: event.target.value })} />
            </label>
            <label className="block text-left text-sm">
              <span className="block font-bold">System Prompt</span>
              <textarea
                className={`mt-1 w-full resize-y rounded-md border px-3 py-2 text-justify text-sm ${expanded ? "h-72" : "h-40"}`}
                placeholder={"# Role\nDescribe what this agent does."}
                value={draft.instructions}
                onChange={(event) => setDraft({ ...draft, instructions: event.target.value })}
              />
            </label>
            <p className="text-left text-xs text-muted-foreground">Connect the node on the canvas before saving it to the workflow.</p>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" size="sm" disabled={!draft.name.trim()}>Add to canvas</Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setCreating(null)}>Cancel</Button>
            </div>
          </form>
        </section>
      )}
      {!selected && !creating && (
        <>
          <section>
            <h3 className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground">NODES</h3>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" size="sm" onClick={() => startCreating("agent")}>
                <Bot /> Agent
              </Button>
              <Button variant="outline" size="sm" onClick={() => startCreating("subagent")}>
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
                    <Wrench className="size-3.5 text-[#a32c28]" />
                    {name}
                  </button>
                </li>
              ))}
              {tools.length === 0 && <li className="px-2 text-sm text-muted-foreground">No tools match.</li>}
            </ul>
          </section>
        </>
      )}
      {saveButton}
    </>
  );

  return (
    <Dialog.Root open={expanded} onOpenChange={setExpanded}>
      <aside className="conexus-settings flex w-[min(20rem,55%)] shrink-0 flex-col gap-5 overflow-y-auto border-l border-[#c7bda4] p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">{title}</h2>
          <Dialog.Trigger asChild>
            <Button variant="ghost" size="icon" className="size-8 shrink-0" aria-label={`Expand ${title}`} title={`Expand ${title}`}>
              <Maximize2 />
            </Button>
          </Dialog.Trigger>
        </div>
        {!expanded && settings}
      </aside>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30" />
        <Dialog.Content
          aria-describedby={undefined}
          className="conexus-settings fixed top-1/2 left-1/2 z-50 flex max-h-[85dvh] w-[min(48rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-5 overflow-y-auto rounded-xl border border-[#c7bda4] p-5 shadow-xl"
        >
          <div className="flex items-center justify-between gap-2">
            <Dialog.Title className="text-base font-semibold">{title}</Dialog.Title>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" aria-label="Return panel to sidebar" title="Return to sidebar">
                <Minimize2 />
              </Button>
            </Dialog.Close>
          </div>
          {settings}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
