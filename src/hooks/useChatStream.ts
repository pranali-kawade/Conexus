"use client";

import { useCallback } from "react";
import type { StreamEvent } from "@/app/api/agents/stream/route";

// Reads the SSE stream from /api/agents/stream and calls onEvent for every parsed event.
// (This is the one frontend call that doesn't use makeHttpRequest: it needs the raw body stream.)
export function useChatStream() {
  const startStream = useCallback(
    async (projectId: string, message: string, onEvent: (event: StreamEvent) => void) => {
      const res = await fetch("/api/agents/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, message }),
      });

      if (!res.ok || !res.body) {
        const data: { error?: string } = await res.json().catch(() => ({}));
        throw new Error(data.error ?? `Chat request failed with status ${res.status}`);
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
