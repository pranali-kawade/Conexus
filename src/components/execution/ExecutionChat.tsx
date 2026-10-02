"use client";

import { useEffect, useRef, useState } from "react";
import { Play, Square } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { makeHttpRequest } from "@/helpers/makeHttpRequest";
import { useChatStream } from "@/hooks/useChatStream";
import { agentTreeSchema, type AgentTree } from "@/lib/agentTree/schema";
import type { ChatMessage } from "@/lib/chatHistory";
import type { ProjectDTO } from "@/services/ProjectService";

type Props = { projectId: string; isActive: boolean };

// Runs the *saved* workflow: the user talks to the tree's root agent, which can call its sub-agents.
export default function ExecutionChat({ projectId, isActive }: Props) {
  const { startStream } = useChatStream();
  const [tree, setTree] = useState<AgentTree | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  // Lets the Stop button cancel the run that is streaming right now.
  const abortRef = useRef<AbortController | null>(null);

  // Follow the newest text: scroll whenever a message is added or the last one grows (same as T4.9).
  const lastContent = messages[messages.length - 1]?.content;
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, lastContent]);

  // Reload the saved tree whenever this tab is opened, so it always runs what was last saved.
  useEffect(() => {
    if (!isActive) return;
    makeHttpRequest<{ project: ProjectDTO }>(`/api/projects/${projectId}`)
      .then(({ project }) => {
        const parsed = agentTreeSchema.safeParse(project.agentTree);
        setTree(parsed.success ? parsed.data : null);
      })
      .catch(() => setTree(null))
      .finally(() => setIsLoading(false));
  }, [isActive, projectId]);

  function appendToLast(text: string) {
    setMessages((msgs) => {
      const last = msgs[msgs.length - 1];
      return [...msgs.slice(0, -1), { ...last, content: last.content + text }];
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const content = input.trim();
    if (!content || isRunning) return;

    const history: ChatMessage[] = [...messages, { role: "user", content }];
    setInput("");
    setMessages([...history, { role: "assistant", content: "" }]);
    setIsRunning(true);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      await startStream(
        "/api/agents/execute",
        { projectId, messages: history.slice(-20) },
        (event) => {
          if (event.type === "token") appendToLast(event.content);
          if (event.type === "error") appendToLast(`\n\n**Error:** ${event.message}`);
        },
        controller.signal
      );
    } catch (error) {
      // Pressing Stop aborts the request on purpose; that's not an error to show.
      if (!controller.signal.aborted) appendToLast(`**Error:** ${(error as Error).message}`);
    } finally {
      abortRef.current = null;
      setIsRunning(false);
    }
  }

  if (isLoading) {
    return <p className="p-4 text-sm text-muted-foreground">Loading workflow...</p>;
  }
  if (!tree) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-muted-foreground">Save a workflow first</p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-background">
      <div className="border-b px-4 py-2 text-sm text-muted-foreground">
        Running <span className="font-medium text-foreground">{tree.root.name}</span>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 && (
          <p className="text-sm text-muted-foreground">Send a message to run your saved workflow.</p>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`rounded-lg px-3 py-2 text-sm ${m.role === "user" ? "ml-16 bg-primary text-primary-foreground" : "mr-16 bg-muted"}`}
          >
            {m.role === "assistant" ? (
              <div className="space-y-2 break-words [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-5 [&_pre]:overflow-x-auto [&_table]:w-full [&_td]:border [&_td]:px-2 [&_th]:border [&_th]:px-2 [&_ul]:list-disc [&_ul]:pl-5">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content || "…"}</ReactMarkdown>
              </div>
            ) : (
              <p className="whitespace-pre-wrap">{m.content}</p>
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      <form className="flex gap-2 border-t p-3" onSubmit={handleSubmit}>
        <Input
          placeholder="Ask your workflow..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isRunning}
        />
        {isRunning ? (
          <Button type="button" variant="outline" onClick={() => abortRef.current?.abort()}>
            <Square className="fill-current" />
            Stop
          </Button>
        ) : (
          <Button type="submit" disabled={!input.trim()}>
            <Play />
            Run
          </Button>
        )}
      </form>
    </div>
  );
}
