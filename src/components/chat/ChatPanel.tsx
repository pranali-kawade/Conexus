"use client";

import { useEffect, useRef, useState } from "react";
import { Send, Square } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Todo } from "@/agent/tools/todos";
import TodoList from "@/components/chat/TodoList";
import AttachmentButton from "@/components/chat/AttachmentButton";
import { useChatStream } from "@/hooks/useChatStream";
import type { ProjectSocket } from "@/hooks/useProjectSocket";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  addMessage,
  appendContent,
  fetchHistory,
  setStreaming,
  setTodos,
} from "@/store/slices/chatSlice";

type Props = { projectId: string; socket: ProjectSocket | null };

export default function ChatPanel({ projectId, socket }: Props) {
  const dispatch = useAppDispatch();
  const { messages, isStreaming, historyStatus } = useAppSelector((state) => state.chat);
  const { startStream } = useChatStream();
  const [input, setInput] = useState("");
  // Streamed text waiting to be "typed" into the chat.
  const queueRef = useRef("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  // Lets the Stop button cancel the answer that is streaming right now.
  const abortRef = useRef<AbortController | null>(null);

  // Load this project's saved conversation (reading files only, no LLM call).
  useEffect(() => {
    const request = dispatch(fetchHistory(projectId));
    return () => request.abort();
  }, [dispatch, projectId]);

  useEffect(() => () => abortRef.current?.abort(), []);

  // The builder's plan: every `update-todos` event replaces the whole list.
  useEffect(() => {
    if (!socket) return;
    const onTodos = ({ todos }: { todos: Todo[] }) => dispatch(setTodos(todos));
    socket.on("update-todos", onTodos);
    return () => {
      socket.off("update-todos", onTodos);
    };
  }, [socket, dispatch]);

  // Smooth typing: every 15ms move a few characters from the queue into the last message.
  // When the queue gets long, release more per tick so the text never lags far behind the model.
  useEffect(() => {
    if (!isStreaming) return;
    const timer = setInterval(() => {
      const queue = queueRef.current;
      if (!queue) return;
      const count = Math.max(3, Math.ceil(queue.length / 20));
      queueRef.current = queue.slice(count);
      dispatch(appendContent(queue.slice(0, count)));
    }, 15);

    return () => {
      clearInterval(timer);
      // The stream is over: show whatever is still queued right away.
      if (queueRef.current) {
        dispatch(appendContent(queueRef.current));
        queueRef.current = "";
      }
    };
  }, [isStreaming, dispatch]);

  // Follow the newest text: scroll whenever a message is added or the last one grows.
  const lastContent = messages[messages.length - 1]?.content;
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, lastContent]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const message = input.trim();
    if (!message || isUploading || abortRef.current || historyStatus === "loading") return;

    setInput("");
    dispatch(addMessage({ role: "user", content: message }));
    dispatch(addMessage({ role: "assistant", content: "" }));
    dispatch(setStreaming(true));

    const controller = new AbortController();
    abortRef.current = controller;
    try {
      await startStream(
        "/api/agents/stream",
        { projectId, message },
        (event) => {
          if (event.type === "token") queueRef.current += event.content;
          if (event.type === "error") queueRef.current += `\n\n**Error:** ${event.message}`;
        },
        controller.signal
      );
    } catch (error) {
      // Pressing Stop aborts the request on purpose; that's not an error to show.
      if (!controller.signal.aborted) queueRef.current += `**Error:** ${(error as Error).message}`;
    } finally {
      abortRef.current = null;
      dispatch(setStreaming(false));
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {historyStatus === "loading" && <p role="status" className="text-sm">Loading chat history…</p>}
        {historyStatus === "failed" && (
          <p role="alert" className="text-sm">Couldn’t load chat history. Reload the page to try again.</p>
        )}
        {historyStatus === "ready" && messages.length === 0 && (
          <p className="text-sm text-muted-foreground">Describe the agents you need in plain English.</p>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`rounded-lg px-3 py-2 text-sm ${
              m.role === "user" ? "ml-8 conexus-prompt-bubble text-foreground" : "mr-8 bg-transparent"
            }`}
          >
            {m.role === "assistant" ? (
              <div className="space-y-2 break-words [&_a]:underline [&_code]:rounded [&_code]:bg-background/60 [&_code]:px-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_pre]:overflow-x-auto [&_pre]:rounded [&_pre]:bg-background/60 [&_pre]:p-2 [&_table]:w-full [&_td]:border [&_td]:px-2 [&_th]:border [&_th]:px-2 [&_ul]:list-disc [&_ul]:pl-5">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
              </div>
            ) : (
              <p className="whitespace-pre-wrap">{m.content}</p>
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="max-h-[30%] shrink-0 overflow-y-auto"><TodoList /></div>
      <form className="conexus-prompt-composer flex gap-2 border-t p-3" onSubmit={handleSubmit}>
        <AttachmentButton projectId={projectId} isUploading={isUploading} onUploadingChange={setIsUploading} disabled={isStreaming} />
        <Input
          className="conexus-prompt-input"
          placeholder="Describe what you need..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isStreaming || historyStatus === "loading"}
        />
        {isStreaming ? (
          <Button type="button" size="icon" variant="outline" aria-label="Stop" title="Stop" onClick={() => abortRef.current?.abort()}>
            <Square className="fill-current" />
          </Button>
        ) : (
          <Button type="submit" size="icon" className="conexus-action" aria-label="Send" disabled={isUploading || !input.trim() || historyStatus === "loading"}>
            <Send />
          </Button>
        )}
      </form>
    </div>
  );
}
