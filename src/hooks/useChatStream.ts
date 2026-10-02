"use client";

import { useCallback } from "react";
import type { StreamEvent } from "@/lib/sse";

// Reads an SSE stream (the chat at /api/agents/stream, or a workflow run at /api/agents/execute) and calls
// onEvent for every parsed event.
// (This is the one kind of frontend call that doesn't use makeHttpRequest: it needs the raw body stream.)
export function useChatStream() {
  const startStream = useCallback(
    async (url: string, body: unknown, onEvent: (event: StreamEvent) => void, signal?: AbortSignal) => {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal, // aborting it (Stop button) cancels the request and the stream
      });

      if (!res.ok || !res.body) {
        const data: { error?: string } = await res.json().catch(() => ({}));
        throw new Error(data.error ?? `Request failed with status ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        // Events end with a blank line. The last piece may be incomplete, so it stays in the buffer.
        const parts = buffer.split("\n\n");
        buffer = parts.pop() ?? "";

        for (const part of parts) {
          for (const line of part.split("\n")) {
            if (line.startsWith("data: ")) {
              onEvent(JSON.parse(line.slice(6)) as StreamEvent);
            }
          }
        }
      }
    },
    []
  );

  return { startStream };
}
