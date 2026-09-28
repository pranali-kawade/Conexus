"use client";

import { useEffect, useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useChatStream } from "@/hooks/useChatStream";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { addMessage, appendContent, clearMessages, fetchHistory, setStreaming } from "@/store/slices/chatSlice";

export default function ChatPanel({ projectId }: { projectId: string }) {
  const dispatch = useAppDispatch();
  const { messages, isStreaming } = useAppSelector((state) => state.chat);
  const { startStream } = useChatStream();
  const [input, setInput] = useState("");

  // Load this project's saved conversation (reading files only, no LLM call).
  useEffect(() => {
    dispatch(clearMessages());
    dispatch(fetchHistory(projectId));
  }, [dispatch, projectId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const message = input.trim();
    if (!message || isStreaming) return;

    setInput("");
    dispatch(addMessage({ role: "user", content: message }));
    dispatch(addMessage({ role: "assistant", content: "" }));
    dispatch(setStreaming(true));

    try {
      await startStream(projectId, message, (event) => {
        if (event.type === "token") dispatch(appendContent(event.content));
        if (event.type === "error") dispatch(appendContent(`\n\n**Error:** ${event.message}`));
      });
    } catch (error) {
      dispatch(appendContent(`**Error:** ${(error as Error).message}`));
    } finally {
      dispatch(setStreaming(false));
    }
  }

  return (
    <div className="flex h-full flex-col">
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
            <p className="whitespace-pre-wrap">{m.content}</p>
          </div>
        ))}
      </div>

      <form className="flex gap-2 border-t p-3" onSubmit={handleSubmit}>
        <Input
          placeholder="Describe what you need..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isStreaming}
        />
        <Button type="submit" size="icon" aria-label="Send" disabled={isStreaming || !input.trim()}>
          <Send />
        </Button>
      </form>
    </div>
  );
}
