// Custom Next.js server with Socket.io attached (run with `npm run dev`).
// Node runs this TypeScript file directly (built-in type stripping), so it only uses erasable syntax
// and doesn't import any app code.
import { createServer } from "node:http";
import next from "next";
import { Server } from "socket.io";

const port = Number(process.env.PORT ?? 3000);
const dev = process.env.NODE_ENV !== "production";

// The HTTP server is created first and given to Next, so Next attaches its own websocket handler
// (dev hot reload) to it right away.
const httpServer = createServer((req, res) => {
  handle(req, res);
});

const app = next({ dev, port, httpServer });
const handle = app.getRequestHandler();
await app.prepare();

// destroyUpgrade: false — by default Socket.io closes every websocket that isn't its own after 1 second,
// which can cut Next's dev connection and make the page keep reloading.
const io = new Server(httpServer, { destroyUpgrade: false });
// API routes emit through this instance (see src/lib/socket.ts).
(globalThis as typeof globalThis & { io?: Server }).io = io;

io.on("connection", (socket) => {
  // The browser asks to join its project's room. We only allow it if our own API says this user owns
  // the project: the request carries the browser's session cookie, so the normal auth check applies.
  socket.on("join", async (projectId: unknown) => {
    if (typeof projectId !== "string") return;
    try {
      const res = await fetch(`http://localhost:${port}/api/projects/${encodeURIComponent(projectId)}`, {
        headers: { cookie: socket.handshake.headers.cookie ?? "" },
      });
      if (res.ok) await socket.join(`project:${projectId}`);
    } catch (error) {
      console.error("[socket] join check failed:", error);
    }
  });

  socket.on("leave", async (projectId: unknown) => {
    if (typeof projectId === "string") await socket.leave(`project:${projectId}`);
  });
});

httpServer.listen(port, () => {
  console.log(`> Conexus ready on http://localhost:${port} (${dev ? "dev" : "production"}, Socket.io on)`);
});
