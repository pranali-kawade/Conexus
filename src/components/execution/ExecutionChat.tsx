"use client";

import { useEffect, useRef, useState } from "react";
import { Play, Square } from "lucide-react";
import { z } from "zod";
import { toast } from "react-toastify";
import AttachmentButton from "@/components/chat/AttachmentButton";
import ExecutionMessage from "@/components/execution/ExecutionMessage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { makeHttpRequest } from "@/helpers/makeHttpRequest";
import { useChatStream } from "@/hooks/useChatStream";
import { agentTreeSchema, type AgentTree } from "@/lib/agentTree/schema";
import type { StreamEvent } from "@/lib/sse";
import type { ChatMessage } from "@/lib/chatHistory";
import type { ProjectDTO } from "@/services/ProjectService";

type Approval = Extract<StreamEvent, { type: "approval" }>;

type Props = { projectId: string; isActive: boolean };

// Runs the *saved* workflow: the user talks to the tree's root agent, which can call its sub-agents.
export default function ExecutionChat({ projectId, isActive }: Props) {
  const { startStream } = useChatStream();
  const [tree, setTree] = useState<AgentTree | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const approval = approvals[0];
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [input, setInput] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [attachment, setAttachment] = useState<{ name: string; description?: string } | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  // Lets the Stop button cancel the run that is streaming right now.
  const abortRef = useRef<AbortController | null>(null);

  // Follow the newest text: scroll whenever a message is added or the last one grows (same as T4.9).
  const lastContent = messages[messages.length - 1]?.content;
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, lastContent, approval?.id, isActive]);

  // Reload the saved tree whenever this tab is opened, so it always runs what was last saved.
  useEffect(() => {
    if (!isActive) return;
    let current = true;
    makeHttpRequest<{ project: ProjectDTO }>(`/api/projects/${projectId}`)
      .then(({ project }) => {
        if (!current) return;
        const parsed = agentTreeSchema.safeParse(project.agentTree);
        setTree(parsed.success ? parsed.data : null);
        setLoadError(!parsed.success && project.agentTree ? z.prettifyError(parsed.error) : null);
      })
      .catch((error: Error) => {
        if (current) setLoadError(error.message);
      })
      .finally(() => {
        if (current) setIsLoading(false);
      });
    return () => { current = false; };
  }, [isActive, projectId]);

  useEffect(() => {
    let active = true;
    makeHttpRequest<{ messages: ChatMessage[] }>(`/api/agents/execute?projectId=${encodeURIComponent(projectId)}`)
      .then(({ messages }) => { if (active) setMessages(messages); })
      .catch((error: Error) => { if (active) setHistoryError(error.message); })
      .finally(() => { if (active) setHistoryLoading(false); });
    return () => {
      active = false;
      abortRef.current?.abort();
    };
  }, [projectId]);

  async function decide(id: string, approved: boolean) {
    setSubmitting(true);
    try {
      await makeHttpRequest("/api/agents/approve", { method: "POST", body: { id, approved } });
      setApprovals((items) => items.filter((item) => item.id !== id));
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  function appendToLast(text: string) {
    setMessages((msgs) => {
      const last = msgs[msgs.length - 1];
      return [...msgs.slice(0, -1), { ...last, content: last.content + text }];
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const prompt = input.trim();
    if (!prompt || isUploading || abortRef.current || historyLoading) return;

    const fileReference = attachment ? `\n\nAttachment from project files: ${attachment.name}` : "";
    const imageContext = attachment?.description ? `\nImage description (generated from the uploaded image):\n${attachment.description}` : "";
    if (prompt.length + fileReference.length > 8000) {
      toast.error("Shorten the prompt to fit the attachment reference.");
      return;
    }
    const content = prompt + fileReference + imageContext.slice(0, 8000 - prompt.length - fileReference.length);
    setAttachment(null);

    const history: ChatMessage[] = [...messages, { role: "user", content }];
    setInput("");
    setMessages([...history, { role: "assistant", content: "" }]);
    setIsRunning(true);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      await startStream(
        "/api/agents/execute",
        { projectId, message: content },
        (event) => {
          if (event.type === "approval") setApprovals((items) => [...items, event]);
          if (event.type === "approval-closed") {
            setApprovals((items) => items.filter((item) => item.id !== event.id));
          }
          if (event.type === "token") appendToLast(event.content);
          if (event.type === "result") {
            setMessages((current) => [...current.slice(0, -1), { role: "assistant", content: event.content }]);
          }
          if (event.type === "error") appendToLast(`\n\n**Error:** ${event.message}`);
        },
        controller.signal
      );
    } catch (error) {
      // Pressing Stop aborts the request on purpose; that's not an error to show.
      if (!controller.signal.aborted) appendToLast(`**Error:** ${(error as Error).message}`);
    } finally {
      if (controller.signal.aborted) setMessages((current) => current.map((item, index) => index === current.length - 1 && !item.content ? { ...item, content: "Execution stopped." } : item));
      abortRef.current = null;
      setApprovals([]);
      setIsRunning(false);
    }
  }

  if (isLoading || historyLoading) {
    return <p className="p-4 text-sm text-muted-foreground">Loading workflow...</p>;
  }
  if (loadError && !isRunning) {
    return <p role="alert" className="whitespace-pre-wrap p-4 text-sm">{loadError}</p>;
  }
  if (!tree && !isRunning) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-muted-foreground">Save a workflow first</p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-[var(--whiteboard-paper)]">
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {historyError && <p role="alert" className="text-sm text-destructive">Could not load execution history. {historyError}</p>}
        {messages.length === 0 && (
          <p className="text-sm text-muted-foreground">Send a message to run your saved workflow.</p>
        )}
        {messages.map((message, i) => <ExecutionMessage key={i} message={message} />)}
        {approval && (
          <section aria-label="Review Google action" className="rounded-lg border border-[#b7cabc] bg-[#f0f5ed] p-3 text-sm">
            <h3 className="font-medium">Approve action · {approval.action}</h3>
            <dl className="my-2 space-y-2">
              {Object.entries(approval.details).map(([label, value]) => (
                <div key={label}>
                  <dt className="font-medium">{label}</dt>
                  <dd className="whitespace-pre-wrap break-all">
                    {Array.isArray(value) ? JSON.stringify(value) : value}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" disabled={submitting} onClick={() => decide(approval.id, true)}>Approve</Button>
              <Button size="sm" variant="outline" disabled={submitting} onClick={() => decide(approval.id, false)}>Decline</Button>
            </div>
          </section>
        )}
        <div ref={bottomRef} />
      </div>
      <form className="conexus-prompt-composer flex flex-wrap items-center gap-2 border-t p-3" onSubmit={handleSubmit}>
        {attachment && (
          <div className="flex w-full min-w-0 items-center gap-2 px-2 text-sm">
            <span className="truncate" title={attachment.name}>{attachment.name}</span>
            <Button type="button" size="sm" variant="ghost" onClick={() => setAttachment(null)}>
              Detach
            </Button>
          </div>
        )}
        <AttachmentButton
          projectId={projectId}
          isUploading={isUploading}
          onUploadingChange={setIsUploading}
          onUploaded={setAttachment}
          disabled={isRunning}
        />
        <Input
          className="conexus-prompt-input min-w-0 flex-1"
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
          <Button type="submit" className="conexus-action" disabled={isUploading || !input.trim()}>
            <Play />
            Run
          </Button>
        )}
      </form>
    </div>
  );
}
