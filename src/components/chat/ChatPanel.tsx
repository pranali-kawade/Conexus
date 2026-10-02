"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Paperclip, Send, Square } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { toast } from "react-toastify";
import remarkGfm from "remark-gfm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Todo } from "@/agent/tools/todos";
import TodoList from "@/components/chat/TodoList";
import { makeHttpRequest } from "@/helpers/makeHttpRequest";
import { useChatStream } from "@/hooks/useChatStream";
import type { ProjectSocket } from "@/hooks/useProjectSocket";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  addMessage,
  appendContent,
  clearMessages,
  fetchHistory,
  setStreaming,
  setTodos,
} from "@/store/slices/chatSlice";

type Props = { projectId: string; socket: ProjectSocket | null };

export default function ChatPanel({ projectId, socket }: Props) {
  const dispatch = useAppDispatch();
  const { messages, isStreaming } = useAppSelector((state) => state.chat);
  const { startStream } = useChatStream();
  const [input, setInput] = useState("");
  // Streamed text waiting to be "typed" into the chat.
  const queueRef = useRef("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  // Lets the Stop button cancel the answer that is streaming right now.
  const abortRef = useRef<AbortController | null>(null);

  // Paperclip: upload a PDF to /api/rag/upload (T6.9) so chat_pdf and search_memory can use it.
  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // let the same file be chosen again later
    if (!file) return;

    const form = new FormData();
    form.append("projectId", projectId);
    form.append("file", file);
    setIsUploading(true);
    try {
      const { chunks } = await makeHttpRequest<{ chunks: number }>("/api/rag/upload", { method: "POST", body: form });
      toast.success(chunks > 0 ? `${file.name} added (${chunks} chunks)` : `${file.name} was already uploaded`);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setIsUploading(false);
    }
  }

  // Load this project's saved conversation (reading files only, no LLM call).
  useEffect(() => {
    dispatch(clearMessages());
    dispatch(setTodos([]));
    dispatch(fetchHistory(projectId));
  }, [dispatch, projectId]);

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
    if (!message || isStreaming) return;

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
      <TodoList />
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 && (
          <p className="text-sm text-muted-foreground">Describe the agents you need in plain English.</p>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`rounded-lg px-3 py-2 text-sm ${
              m.role === "user" ? "ml-8 bg-primary text-primary-foreground" : "mr-8 bg-muted"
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

      <form className="flex gap-2 border-t p-3" onSubmit={handleSubmit}>
        <input ref={fileInputRef} type="file" accept="application/pdf,.pdf" className="hidden" onChange={handleFile} />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Upload a PDF"
          title="Upload a PDF (max 10 MB)"
          disabled={isUploading}
          onClick={() => fileInputRef.current?.click()}
        >
          {isUploading ? <Loader2 className="animate-spin" /> : <Paperclip />}
        </Button>
        <Input
          placeholder="Describe what you need..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isStreaming}
        />
        {isStreaming ? (
          <Button type="button" size="icon" variant="outline" aria-label="Stop" title="Stop" onClick={() => abortRef.current?.abort()}>
            <Square className="fill-current" />
          </Button>
        ) : (
          <Button type="submit" size="icon" aria-label="Send" disabled={!input.trim()}>
            <Send />
          </Button>
        )}
      </form>
    </div>
  );
}
