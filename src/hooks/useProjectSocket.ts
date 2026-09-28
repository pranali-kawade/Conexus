"use client";

import { useEffect, useState } from "react";
import { io, type Socket } from "socket.io-client";
import type { ServerEvents } from "@/lib/socket";

type ListenEvents = { [E in keyof ServerEvents]: (data: ServerEvents[E]) => void };
type EmitEvents = { join: (projectId: string) => void; leave: (projectId: string) => void };

export type ProjectSocket = Socket<ListenEvents, EmitEvents>;

// One Socket.io connection per open workflow page, joined to room "project:<projectId>".
// Components subscribe to the events they need with socket.on / socket.off.
export function useProjectSocket(projectId: string): ProjectSocket | null {
  const [socket, setSocket] = useState<ProjectSocket | null>(null);

  useEffect(() => {
    const s: ProjectSocket = io(); // same origin as the page (server.ts)
    // Join on every (re)connect (rooms are forgotten when a connection drops), and only hand the socket
    // to components once it is connected.
    const onConnect = () => {
      s.emit("join", projectId);
      setSocket(s);
    };
    s.on("connect", onConnect);
    return () => {
      s.off("connect", onConnect);
      s.disconnect();
      setSocket(null);
    };
  }, [projectId]);

  return socket;
}
