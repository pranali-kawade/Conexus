"use client";

import { useCallback } from "react";
import { GENERIC_ERROR, NETWORK_ERROR } from "@/helpers/makeHttpRequest";
import type { StreamEvent } from "@/lib/sse";

// Reads an SSE stream (the chat at /api/agents/stream, or a workflow run at /api/agents/execute) and calls
// onEvent for every parsed event.
// (This is the one kind of frontend call that doesn't use makeHttpRequest: it needs the raw body stream.)
export function useChatStream() {
  const startStream = useCallback(
    async (url: string, body: unknown, onEvent: (event: StreamEvent) => void) => {
      // Thrown errors always carry a message that is safe to show; details go to the console.
      let res: Response;
      try {
        res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      } catch (error) {
        console.error(`[stream] ${url} failed:`, error);
        throw new Error(NETWORK_ERROR);
      }

      if (!res.ok || !res.body) {
        const data: { error?: string } = await res.json().catch(() => ({}));
        console.error(`[stream] ${url} → ${res.status}`, data);
        throw new Error(data.error ?? GENERIC_ERROR);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        let chunk: ReadableStreamReadResult<Uint8Array>;
        try {
          chunk = await reader.read();
        } catch (error) {
          console.error(`[stream] ${url} connection dropped:`, error);
          throw new Error(NETWORK_ERROR);
        }
        const { done, value } = chunk;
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
