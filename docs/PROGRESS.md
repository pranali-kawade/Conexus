# Progress

One entry per task: files changed, how to test it, and what was built and why.

## T1.1 Project init + route groups
- Files: `package.json`, `tsconfig.json`, `eslint.config.mjs`, `next.config.ts`, `postcss.config.mjs`,
  `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/(public)/login/page.tsx`,
  `src/app/(private)/layout.tsx`, `src/app/(private)/dashboard/page.tsx`,
  `src/app/(private)/workflows/[projectId]/page.tsx`, `.gitignore`, `docs/DECISIONS.md`
- Test: `npm run dev`, then open `/login`, `/dashboard` and `/workflows/abc` — each renders its heading.
- What & why: Created the Next.js 16 App Router project (TypeScript, `src/`, ESLint, Tailwind) with
  create-next-app. Two route groups split the app: `(public)` for pages anyone can see (login) and
  `(private)` for pages that will need a session (dashboard, workflows). Route groups in parentheses don't
  appear in the URL. The workflow page reads `projectId` from `params`, which is a Promise in Next 16,
  so the page is `async` and awaits it. `/` redirects to `/dashboard`.

## T1.2 Path alias
- Files: `tsconfig.json` (already had it), `src/app/layout.tsx`
- Test: `npx tsc --noEmit` passes; `src/app/layout.tsx` imports `@/app/globals.css`.
- What & why: `tsconfig.json` maps `@/*` to `./src/*` (create-next-app set this up). With the alias,
  imports look like `@/components/ui/button` instead of long `../../..` chains, which stay correct when
  files move. The root layout now imports its CSS through the alias to prove it resolves.

## T1.3 Tailwind + shadcn/ui
- Files: `components.json`, `src/app/globals.css`, `src/lib/utils.ts`, `src/components/ui/{button,input,card,avatar,dropdown-menu,skeleton}.tsx`, `src/app/(private)/dashboard/page.tsx`, `package.json`
- Test: open `/dashboard` — a styled shadcn "New Project" button shows under the heading.
- What & why: Tailwind v4 came with create-next-app. `npx shadcn init` set up the design tokens (CSS
  variables in `globals.css`) and `components.json`, then we added only the six components the task lists.
  shadcn copies component source into `src/components/ui`, so we own and can read the code, rather than
  importing a black-box UI library. The dashboard renders a Button to prove it works.

## T1.4 Layouts, navbar, avatar dropdown, login page
- Files: `src/components/layout/Navbar.tsx`, `src/app/(private)/layout.tsx`, `src/app/(public)/login/page.tsx`
- Test: `/dashboard` shows the navbar ("Conexus" left, avatar right); clicking the avatar opens a menu
  with "Sign out". `/login` shows a centered card with "Continue with Google".
- What & why: The Navbar is a client component because the dropdown needs click handling in the browser.
  The private layout renders it above every private page, so the dashboard and workflow pages share it
  without repeating code. The login page is a plain server component with a shadcn Card. Neither button
  does anything yet; Google sign-in and sign-out are wired up in T2.1.

## T1.5 Workspace wrapper (server vs client)
- Files: `src/components/workspace/Workspace.tsx`, `src/app/(private)/workflows/[projectId]/page.tsx`
- Test: open `/workflows/abc` — two empty panels: "Chat" on the left, "Canvas for abc" on the right.
- What & why: The page stays a Server Component: it only awaits `params` and passes `projectId` down.
  `Workspace` is marked `'use client'` because it will need browser features (state, mouse events for
  resizing, the chat stream). Keeping the boundary at the Workspace means the page itself ships no
  JavaScript, and only the interactive part runs in the browser.

## T1.6 Reusable project card
- Files: `src/components/dashboard/ProjectCard.tsx`, `src/app/(private)/dashboard/page.tsx`
- Test: `/dashboard` shows 4 cards in a grid (1 column on phones, up to 4 on wide screens) and a
  "+ New Project" button; clicking a card opens `/workflows/<id>`.
- What & why: `ProjectCard` takes `{ id, name, updatedAt }` and wraps a shadcn Card in a Next `Link`,
  so the whole card is clickable. The date is shown raw for now (formatted in T3.6). The dashboard maps a
  hard-coded array to cards; it is replaced with real data from Redux in T3.4. Tailwind's responsive
  `grid-cols-*` classes make the grid adapt to screen width.

## T1.7 Lucide icons
- Files: `src/components/layout/Navbar.tsx`, `src/app/(private)/dashboard/page.tsx`, `src/components/workspace/Workspace.tsx`
- Test: the dashboard button shows a Plus icon, the avatar menu shows LogOut next to "Sign out", and the
  workflow page's chat panel has a Send icon button.
- What & why: `lucide-react` was already installed by `shadcn init` (it is shadcn's icon set), so nothing
  new was installed. Icons are plain React components (`<Plus />`), sized automatically by the shadcn
  Button styles. The chat panel got a minimal input + Send button so the Send icon has a place; the form
  does nothing yet (the chat stream comes in Week 4).

## T1.8 Resizable chat sidebar
- Files: `src/components/workspace/Workspace.tsx`
- Test: on `/workflows/abc`, drag the thin bar between the panels; the chat panel resizes and stops at
  280px and 700px.
- What & why: `width` (default 400) and `isDragging` live in `useState`. Pressing the 4px handle sets
  `isDragging`; a `useEffect` then adds `mousemove`/`mouseup` listeners on `window` (not the handle, so
  dragging keeps working when the mouse leaves the thin bar). `mousemove` clamps `e.clientX` to 280–700,
  `mouseup` stops dragging, and the effect's cleanup removes both listeners so none leak.

## T1.9 No text selection while dragging
- Files: `src/components/workspace/Workspace.tsx`
- Test: drag the resize handle across the chat text; nothing gets highlighted and the cursor stays `col-resize`.
- What & why: While `isDragging` is true, the same effect that adds the mouse listeners sets
  `document.body.style.userSelect = 'none'` and `cursor = 'col-resize'`. Its cleanup (which runs when
  dragging stops or the component unmounts) resets both. Without this, the browser treats the drag as a
  text selection and highlights everything the mouse passes over.

**Week 1 complete.**

## T2.1 Better Auth + Google OAuth
- Files: `src/lib/auth.ts`, `src/lib/auth-client.ts`, `src/app/api/auth/[...all]/route.ts`,
  `src/app/(private)/layout.tsx`, `src/components/layout/Navbar.tsx`, `src/components/auth/GoogleSignInButton.tsx`,
  `src/app/(public)/login/page.tsx`, `.env.example`
- Test: visit `/dashboard` while logged out → redirected to `/login`. Click "Continue with Google", log
  in, land on `/dashboard` with your Google picture in the navbar. "Sign out" returns you to `/login`.
- What & why: `auth.ts` is the server config: Google as the only provider, users/sessions/accounts
  stored in MongoDB through Better Auth's adapter. `[...all]/route.ts` hands every `/api/auth/*` request to
  Better Auth (sign-in redirect, Google callback, session, sign-out). `auth-client.ts` gives the browser
  `signIn`/`signOut`. The private layout reads the session from the request cookies on the server and
  redirects to `/login` when there is none, so every private page is protected in one place.

## T2.2 Google Cloud Console config (manual step)
- Files: `docs/SETUP.md`
- Test: follow SETUP.md, then log in with Google (same test as T2.1).
- What & why: Google only redirects back to URLs registered on the OAuth client, so the redirect URI
  `http://localhost:3000/api/auth/callback/google` (Better Auth's callback path) must be added in the
  Console. The three basic scopes let us read the user's email, name and picture. This is a manual step
  in Google's website, so the task is documentation only.

## T2.3 connectDB with caching
- Files: `src/lib/db.ts`, `docs/BLOCKERS.md`
- Test: create two projects in a row (after T2.7); the server console shows `[db] MongoDB connected` only once.
- What & why: `connectDB()` opens one Mongoose connection and stores the *promise* on `globalThis`. In dev,
  Next.js reloads modules on every save, which would normally open a new connection each time and
  eventually hit Atlas's connection limit; `globalThis` survives those reloads. Caching the promise (not
  the finished connection) also means two requests arriving at once share the same connect call. If the
  connection fails, the cache is cleared so the next request retries.

## T2.4 Project schema
- Files: `src/models/Project.ts`
- Test: after "+ New Project" (T2.7), the `projects` collection has a document with `name`, `userId`,
  `createdAt` and `updatedAt`.
- What & why: A Mongoose schema with `name` (defaults to "Untitled Project") and `userId` (indexed,
  because every query filters by it). `timestamps: true` makes Mongoose manage `createdAt`/`updatedAt`,
  which the dashboard sorts by. The `models.Project || model(...)` guard avoids the "Cannot overwrite
  model" error when Next.js hot-reloads the file. `ProjectDoc` is inferred from the schema, so the type
  can't drift from the fields.

## T2.5 ProjectService singleton
- Files: `src/services/ProjectService.ts`
- Test: used by the API routes from T2.7 onward; creating, listing, opening and renaming projects all go through it.
- What & why: All project database code lives in one class. The constructor is private and
  `getInstance()` always returns the same object, so there is one shared service (the Singleton pattern the
  Book of Work asks for). Every method calls `connectDB()` first and filters by `userId`, so a user can
  never read or change another user's project. Results are converted to a plain `ProjectDTO`
  (`id`, `name`, `updatedAt` as a string) that can be sent as JSON. A malformed id returns `null`
  instead of crashing with a Mongoose CastError.

## T2.6 withAuth + withHeaderHandler
- Files: `src/lib/api/withAuth.ts`, `src/lib/api/withHeaderHandler.ts`
- Test: calling `POST /api/projects` while logged out returns `401 { error: "Unauthorized" }`; any server
  error returns `500 { error: "<message>" }` and is printed in the server console.
- What & why: Two small higher-order functions (functions that take a handler and return a new handler)
  so every API route gets the same auth check and error handling without repeating code. `withAuth`
  reads the session from the request headers and passes `user` to the handler. `withHeaderHandler`
  wraps everything in try/catch. Usage: `export const POST = withHeaderHandler(withAuth(async (req, ctx, user) => ...))`.
  They are generic over `ctx`, so dynamic routes keep their typed `params`.

## T2.7 POST /api/projects
- Files: `src/app/api/projects/route.ts`, `src/components/dashboard/NewProjectButton.tsx`, `src/app/(private)/dashboard/page.tsx`
- Test: click "+ New Project" → a new document appears in the `projects` collection and the browser opens
  `/workflows/<new id>`.
- What & why: The route is wrapped in `withHeaderHandler(withAuth(...))`, so only logged-in users can
  create projects and errors become JSON. It asks `ProjectService` to create a project owned by
  `user.id` and returns `{ id }` with status 201 ("Created"). The button is a small client component
  (the dashboard page stays a server component) that posts, then navigates to the new project.

## T2.8 Offline access / refresh tokens
- Files: `src/lib/auth.ts`
- Test: sign out, sign in again; the user's document in the MongoDB `account` collection has a `refreshToken`.
- What & why: By default Google gives only a short-lived access token (about 1 hour). `accessType: 'offline'`
  asks for a refresh token too, which Better Auth saves in the `account` collection. Google normally only
  sends the refresh token the first time a user agrees, so `prompt: 'consent'` shows the consent screen on
  each login and makes sure we always get one. Week 11's Google tools use it.

## T2.9 makeHttpRequest helper
- Files: `src/helpers/makeHttpRequest.ts`, `src/components/dashboard/NewProjectButton.tsx`
- Test: "+ New Project" still works; logged out (or with the DB down) it shows the API's error message.
- What & why: One function for all frontend API calls: `makeHttpRequest<T>(url, { method, body })`. It sets
  JSON headers, stringifies the body, parses the JSON reply and, when the status isn't 2xx, throws
  `Error(data.error)` so callers can just use try/catch. The generic `T` types the result. The New Project
  button now uses it. No retries or interceptors, on purpose.

**Week 2 complete.**

## T3.1 Redux store
- Files: `src/store/index.ts`, `src/store/hooks.ts`, `package.json`
- Test: `npx tsc --noEmit` passes; the store is used by the dashboard from T3.4.
- What & why: Redux Toolkit holds app state that several components share (project list, chat). `makeStore()`
  calls `configureStore`; `RootState` and `AppDispatch` are derived from it so they update automatically as
  slices are added. `hooks.ts` makes typed versions of `useDispatch`/`useSelector` with React-Redux's
  `withTypes()`, so components get autocomplete and type errors instead of `any`.

## T3.2 projectSlice
- Files: `src/store/slices/projectSlice.ts`, `src/store/index.ts`
- Test: used from T3.4; the Redux state has `projects: { items, isPending, error, hasMore }`.
- What & why: A Redux Toolkit slice for the project list. Three thunks (`createAsyncThunk`) call the API
  through `makeHttpRequest`: `fetchProjects({ skip, limit })`, `createProject()` and
  `updateProjectName({ id, name })`. Each has pending/fulfilled/rejected handlers: pending clears the error
  (and sets `isPending` for the list), fulfilled stores the result, rejected saves the error message.
  The first page replaces `items` and later pages are appended, which makes "Load more" work.

## T3.3 Pagination with skip/limit
- Files: `src/app/api/projects/route.ts`, `package.json` (zod)
- Test: `GET /api/projects?skip=0&limit=12` returns `{ projects, hasMore }`, newest first; `limit=500` is
  capped to 50; `skip=-1` returns 400. On the dashboard (after T3.4), "Load more" appears when `hasMore` is true.
- What & why: Offset pagination: `skip` says how many projects to jump over and `limit` how many to return.
  Zod parses the query strings into numbers with defaults (0 and 12) and rejects bad values with a 400.
  `limit` is capped at 50 so one request can't load everything. Sorting by `updatedAt` descending (in
  ProjectService) puts recently edited projects first. We fetch `limit + 1` rows to know if more exist.

## T3.4 Cards from Redux
- Files: `src/components/dashboard/ProjectList.tsx`, `src/app/(private)/dashboard/page.tsx`
- Test: `/dashboard` lists your real projects (newest first). With more than 12 projects, "Load more"
  appends the next 12.
- What & why: The hard-coded array is gone. `ProjectList` is a client component that dispatches
  `fetchProjects({ skip: 0, limit: 12 })` once on mount and renders `items` from the Redux store as
  `ProjectCard`s. "Load more" dispatches the next page with `skip = items.length`, and the slice appends
  it. The dashboard page itself stays a server component that just lays out the header and the list.

## T3.5 Loading indicators
- Files: `src/components/dashboard/ProjectList.tsx`, `src/components/dashboard/NewProjectButton.tsx`
- Test: reload `/dashboard` — gray skeleton cards pulse until projects load. Click "+ New Project" quickly
  twice — the button turns into a spinner and is disabled, and only one project is created.
- What & why: While `isPending` is true the grid shows four shadcn `Skeleton` cards (after any cards already
  loaded, so "Load more" also shows them). The New Project button now dispatches the `createProject` thunk.
  It sets a local `isCreating` flag first, which disables the button and swaps the Plus icon for a spinning
  `Loader2`; the flag stays on until the page navigates away (or resets on error).

## T3.6 formatDate
- Files: `src/helpers/formatDate.ts`, `src/components/dashboard/ProjectCard.tsx`
- Test: a new project's card says "Updated just now"; after a few minutes "Updated 5 min ago"; older
  projects show a date like "Updated Jul 29, 2026".
- What & why: Turns an ISO date string into friendly text by comparing it with `Date.now()`: under a
  minute → "just now", under an hour → minutes, under a day → hours, otherwise the date formatted with
  the built-in `Intl.DateTimeFormat` (month short, day, year). No date library is needed for this. The
  formatter is created once at module level because building one is slower than using it.

## T3.7 /workflows/[projectId] route
- Files: `src/app/api/projects/[projectId]/route.ts`, `src/components/workspace/Workspace.tsx`
- Test: open one of your projects — its name appears in the header bar above the chat and canvas. Open
  `/workflows/abc` or another user's project id — the page says "Project not found".
- What & why: The API route reads `projectId` from `ctx.params` (a Promise in Next 16) and asks
  `ProjectService.getProject(id, user.id)`. Because the query also filters by `userId`, someone else's
  project looks exactly like a missing one: 404, so ids of other users' projects can't be probed. The
  Workspace loads the project with `makeHttpRequest` on mount and shows the API's "Project not found"
  message when the request fails.

## T3.8 Rename on blur
- Files: `src/app/api/projects/[projectId]/route.ts` (PUT), `src/components/workspace/ProjectNameInput.tsx`,
  `src/components/workspace/Workspace.tsx`
- Test: on a workflow page, click the name, type a new one, press Enter (or click elsewhere), reload —
  the new name stays. Clearing the name and blurring puts the old name back without a request.
- What & why: The header name is a plain `<input>`. On blur it dispatches `updateProjectName`, which calls
  `PUT /api/projects/[projectId]`. Enter just blurs the input so the save logic runs in one place. The
  request is skipped if the trimmed name is empty or unchanged. The route validates `{ name }` with Zod
  (trimmed, 1–100 chars) and returns 400 with the Zod message if it's invalid, 404 if the project isn't yours.

## T3.9 Provider in layout
- Files: `src/store/StoreProvider.tsx`, `src/app/layout.tsx`
- Test: the dashboard list (T3.4) and rename (T3.8) work — they need the Redux store to be provided.
- What & why: React-Redux's `<Provider>` makes the store available to every component through hooks.
  The root layout is a Server Component and can't create client state, so `StoreProvider` is a small
  `'use client'` wrapper. It creates the store with `useState(makeStore)`: the function runs only on the
  first render, so re-renders keep the same store instead of making a new empty one.

**Week 3 complete.**

## T4.1 LLM factory
- Files: `src/lib/llm/factory.ts`, `docs/SETUP.md` (env names), `package.json`
- Test: used by the chat stream (T4.2). With the env set, sending a chat message gets a model reply.
- What & why: `getModel(provider, modelName?, maxTokens?)` returns a LangChain chat model for Fireworks or
  Cerebras, so the rest of the app never imports a provider class directly. Every model gets
  `maxRetries: 1` (LangChain's default of 6 retries would burn free-tier quota), a `maxTokens` cap
  (`MAX_TOKENS`: chat 1024, summary 512, AgentTree 4096) and a low temperature. `getSmallModel()` and
  `getLargeModel()` pick the cheap and the large model from env. There is no mock model.

## T4.2 SSE endpoint
- Files: `src/app/api/agents/stream/route.ts`
- Test: from the browser console on a logged-in page:
  `fetch('/api/agents/stream',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({projectId:'<id>',message:'hi'})})`
  — the Network tab shows `data: {"type":"token",...}` lines arriving, then `data: {"type":"done"}`.
- What & why: Server-Sent Events let the server push the answer word by word over one normal HTTP response.
  The route validates `{ projectId, message }` with Zod, checks the project is the user's, then returns a
  `ReadableStream`. Inside it, `model.stream()` yields chunks and each one is written as
  `data: {"type":"token","content":"..."}\n\n`; the blank line ends one event. A final `done` event (or an
  `error` event if the model fails) tells the browser to stop. `Content-Type: text/event-stream` and
  `Cache-Control: no-cache` stop proxies from buffering the stream.

## T4.3 ChatHistory logging
- Files: `src/lib/chatHistory.ts`, `src/app/api/agents/stream/route.ts`
- Test: send a chat message, then open `workspace/<projectId>/memory/daily/<today>.md` — it has
  `## [HH:MM] user` with your message and `## [HH:MM] assistant` with the full reply.
- What & why: `appendMessage(projectId, role, content)` adds one entry to today's Markdown log with
  `fs.promises.appendFile`, creating the folders first (`mkdir` with `recursive: true`). Plain Markdown
  files are the agent's short-term memory: easy to read by eye, and later (Week 5–6) summarized and
  searched. The stream route writes the user message before calling the model and the assistant's full
  answer after the stream ends (using the buffer described in T4.4).

## T4.4 Backend chunk buffer
- Files: `src/app/api/agents/stream/route.ts` (code added together with T4.3, which needed it)
- Test: same as T4.3 — the assistant entry in the daily log contains the complete answer, not one chunk.
- What & why: The model sends the answer in many small chunks. While forwarding each chunk to the browser,
  the route also adds it to a `fullText` string. When the stream ends, `fullText` is the complete answer,
  which is what gets logged. The same buffer is what the think-tag filter (T4.5) works on, so hidden
  reasoning is removed before logging too.

## T4.5 Strip `<think>` and transfer tags
- Files: `src/lib/sanitize.ts`, `src/app/api/agents/stream/route.ts`
- Test: set `LLM_SMALL_MODEL` to a reasoning model (one that writes `<think>...</think>`), ask a question —
  the chat shows only the answer, and the daily log has no `<think>` text either.
- What & why: `stripThinking(text)` removes `<think>...</think>` and `<transfer>...</transfer>` blocks from
  a finished text (used before logging). While streaming, a tag can arrive in pieces (`"<thi"` then
  `"nk>"`), so `createStreamFilter()` keeps a small tail buffer: if the end of the text could be the start
  of a tag, it waits for the next chunk before sending it. While inside an open `<think>`, nothing is sent.
  `flush()` releases held-back text at the end. The optional "thinking" events were not built (the UI has
  no "Thought process" panel).

## T4.6 Frontend stream reader
- Files: `src/hooks/useChatStream.ts`
- Test: used by the chat panel (T4.7/T4.9); a sent message's answer appears as it streams.
- What & why: `EventSource` only supports GET, and we need to POST the message, so the hook uses `fetch`
  and reads `res.body.getReader()` directly. Network chunks don't line up with events: one read can hold
  half an event or three events. So bytes are decoded with a `TextDecoder` into a text buffer, the buffer is
  split on `\n\n` (the end of an SSE event), each `data: ` line is parsed as JSON and passed to `onEvent`,
  and the last, possibly incomplete piece stays in the buffer for the next read.

## T4.7 chatSlice + history endpoint
- Files: `src/lib/chatHistory.ts` (`parseDailyLog`, `readHistory`), `src/app/api/chat-history/route.ts`,
  `src/store/slices/chatSlice.ts`, `src/store/index.ts`, `src/components/chat/ChatPanel.tsx`,
  `src/components/workspace/Workspace.tsx`
- Test: chat a little, reload the workflow page — the whole conversation comes back, oldest first.
  Another project shows its own (or an empty) history.
- What & why: `GET /api/chat-history?projectId=` reads every `memory/daily/*.md` file of the project
  (sorted by filename, which is the date) and turns each `## [HH:MM] role` header into a new
  `{ role, content }` message. `chatSlice` holds `{ messages, isStreaming }` with `addMessage`,
  `appendContent` (adds streamed text to the last message) and `clearMessages`, plus a `fetchHistory`
  thunk. The new `ChatPanel` loads history on mount; on Send it adds the user message and an empty
  assistant message, then appends each streamed token to it.

## T4.8 Markdown rendering
- Files: `src/components/chat/ChatPanel.tsx`, `package.json`
- Test: ask "give me a table of 3 fruits and a bullet list" — the reply shows a real table and bullets,
  not raw `|` and `-` characters.
- What & why: Models answer in Markdown. `react-markdown` turns it into React elements (it never uses
  `dangerouslySetInnerHTML`, so model output can't inject HTML), and `remark-gfm` adds GitHub extras like
  tables and strikethrough. Only assistant messages are rendered this way; user text stays plain.
  Tailwind v4 has no default list/table styles, so a few `[&_ul]:list-disc`-style classes on the wrapper
  style the generated tags. No syntax highlighting, as the task says.

## T4.9 Smooth typing + autoscroll
- Files: `src/components/chat/ChatPanel.tsx`
- Test: ask for a long answer — it types out evenly instead of in bursts, and the chat keeps scrolling
  so the newest line stays visible.
- What & why: Network chunks arrive unevenly (sometimes a whole sentence at once). Instead of showing them
  immediately, tokens are added to a `useRef` string queue (a ref, so adding to it doesn't re-render).
  While streaming, a `setInterval` every 15ms moves a few characters from the queue into the message with
  `appendContent`; if the queue grows, it moves more per tick so the text never falls far behind. When
  streaming ends, the interval is cleared and anything left is shown at once. An empty `bottomRef` div
  sits after the last message, and an effect calls `scrollIntoView({ behavior: 'smooth' })` whenever the
  message count or the last message's text changes.

**Week 4 complete.**

## T5.1 File tools
- Files: `src/agent/tools/fs/index.ts`, `src/agent/workspace.ts` (the path helpers T5.2 describes; the
  tools can't reject bad paths without them, so they were written here)
- Test: once an agent uses these tools (Week 9), ask it to write `notes/hello.md` — the file appears in
  `workspace/<projectId>/notes/`. Asking it to read `../../package.json` returns an "outside the project
  workspace" error.
- What & why: Three LangChain `tool()`s with Zod schemas: `write_file`, `read_file`, `append_file`. The
  schema tells the model what arguments to send, and LangChain validates them. The tools are shared by
  all projects; each call reads `projectId` from the run config (`configurable.projectId`). Every path
  goes through `resolveSafe`, which resolves it inside `workspace/<projectId>/` and rejects anything
  that ends up outside (e.g. `..`). Errors are returned as text so the agent can see them and retry.

## T5.2 process.cwd() root
- Files: `src/agent/workspace.ts`, `src/lib/chatHistory.ts`
- Test: chat logs still land in `workspace/<projectId>/memory/daily/` (same as T4.3).
- What & why: `getWorkspaceRoot(projectId)` returns `path.join(process.cwd(), 'workspace', projectId)` and
  `resolveSafe(projectId, relPath)` resolves a path inside it (both written in T5.1). `process.cwd()` is
  the project folder when the Next.js server runs, so workspaces live next to the code. The chat
  history code now uses `getWorkspaceRoot` too, so every file access goes through the same helper, which
  also checks that `projectId` is a 24-character ObjectId (so the id itself can't contain `..`).

## T5.3 MemoryManager
- Files: `src/agent/memory/MemoryManager.ts`
- Test: used by the ContextAssembler (T5.7) and summarization (T5.9); after chatting, `getTodayLog()`
  returns today's log and `getMemoryFile()` returns `memory/Memory.md` (empty until T5.9 writes it).
- What & why: One object per project (`new MemoryManager(projectId)`) that knows the memory folder
  layout: `memory/daily/YYYY-MM-DD.md` for raw conversation, `memory/Memory.md` for the long-lived summary,
  and `memory/archive/` for old days. `appendInteraction` reuses the Week 4 `appendMessage`, so there is
  only one place that writes the log format. Missing files read as empty text instead of throwing.
  `archiveDay(date)` moves a daily file to `archive/`; T6.8 adds summarizing and vectorizing first.

## T5.4 glob tool
- Files: `src/agent/tools/fs/index.ts`, `package.json` (glob)
- Test: ask an agent (Week 9+) to "list all markdown files" — it calls `glob_files("**/*.md")` and gets
  paths like `memory/daily/2026-09-28.md`. `glob_files("../**")` returns a rejection error.
- What & why: `glob_files(pattern)` uses the `glob` package with `cwd` set to the project workspace, so the
  results are relative paths inside it. Patterns that are absolute or contain `..` are rejected before
  searching, and each match is checked with `resolveSafe` as a second guard. At most 100 paths are
  returned (with a note when there are more) so a big folder can't flood the model's context.

## T5.5 grep tool
- Files: `src/agent/tools/fs/index.ts`
- Test: after some chats, ask an agent to "find where I mentioned invoices" — it calls
  `grep_files("invoice", "memory/**/*.md")` and gets lines like `memory/daily/2026-09-28.md:4: ...`.
- What & why: `grep_files(regex, globPattern?)` picks files with the same safe glob helper as T5.4
  (default `**/*`), reads each with `fs.readFile`, and tests every line with a JavaScript `RegExp`. Matches
  come back as `file:line: text`, 1-based line numbers like real grep. It stops at 50 matches. It's plain
  Node rather than running the `grep` command, so there is no shell, no command injection risk, and it
  works the same on every OS. An invalid regex returns a clear error message.

## T5.6 read_file offset/limit
- Files: `src/agent/tools/fs/index.ts`
- Test: write a 500-line file, ask the agent to read it — the first result ends with `[lines 0-200 of 500]`
  and the agent can call again with `offset: 200` to continue.
- What & why: Reading a huge file in one go would fill the model's context window and cost many tokens.
  `read_file` now takes optional `offset` (first line, default 0) and `limit` (default 200, max 1000),
  returns only those lines, and ends with a note like `[lines 0-200 of 1340]` so the agent knows there is
  more and where to continue. The defaults live in the Zod schema, so the model can simply leave them out.

## T5.7 ContextAssembler
- Files: `src/agent/memory/ContextAssembler.ts`, `src/app/api/agents/stream/route.ts`
- Test: tell the chat "my name is Asha", then in a new message ask "what's my name?" — it answers from
  today's log.
- What & why: `assemble({ projectId, userMessage })` returns the system prompt built in a fixed order:
  (1) base instructions, (2) `Memory.md`, the long-lived profile/summary, (3) relevant memory — for now
  today's log; the RAG results join this layer in Week 6. General rules come first and the most specific,
  recent context last. The order is hard-coded on purpose (the task says not to make it configurable).
  The chat route now sends `[SystemMessage(assembled), HumanMessage(message)]`, and assembles *before*
  logging the new message so it doesn't appear twice.

## T5.8 toolMonitoringMiddleware
- Files: `src/agent/middleware/toolMonitoring.ts`
- Test: once agents use tools (Week 9), the server console prints
  `[tool] start write_file args={...}` and then `[tool] end write_file ok in 12ms` for each call.
- What & why: LangChain v1 agents (`createAgent`) accept middleware. We checked the installed
  `langchain` types: `createMiddleware({ name, wrapToolCall })` gets each tool call `request` and a
  `handler` that actually runs the tool. We log the tool name and arguments, run it, then log how long it
  took and whether it succeeded or threw. Being middleware, it works for every tool without changing
  the tools. In Week 10 the same hook also emits Socket.io events.

## T5.9 Token estimate + summarize at 8k
- Files: `src/agent/utils/tokens.ts`, `src/agent/memory/ContextAssembler.ts`, `src/agent/memory/MemoryManager.ts`
- Test: have a long chat in one day (roughly 30 KB of text). On the next message the server logs
  `[llm] summarize-log ...`, `memory/Memory.md` gets a `### Summary` section, and today's log keeps only
  the 6 newest entries.
- What & why: `estimateTokens(text)` = UTF-8 bytes ÷ 4, a common rule of thumb, so no tokenizer package is
  needed. `assemble()` builds the prompt; if it's over 8000 tokens it summarizes every entry of today's
  log except the newest 6 with the *small* model (max 512 output tokens), appends the summary to
  `Memory.md`, rewrites today's file with just the recent entries, and rebuilds the prompt. This runs at
  most once per message, only when the user sends something, so the context stays bounded without extra
  LLM calls.

**Week 5 complete.**

## T6.1 Pinecone + Cohere
- Files: `src/lib/vector/pinecone.ts`, `docs/SETUP.md` (env names), `package.json`
- Test: used by ingestion and retrieval (T6.2, T6.7). After uploading a PDF (T6.9), the Pinecone console
  shows vectors in a namespace named after the project id.
- What & why: `getVectorStore(projectId)` returns LangChain's `PineconeStore` over our one existing index,
  with `namespace = projectId` so projects never see each other's data. Vectors come from
  `CohereEmbeddings` with the model always passed explicitly (`embed-english-v3.0`, 1024 dimensions —
  the index was created with that size, so a different model wouldn't fit). LangChain's Cohere class
  sends `input_type: search_document` when embedding documents and `search_query` when embedding a
  question, which Cohere v3 needs for good results. We never create indexes from code.

## T6.2 Parent-document retriever
- Files: `src/lib/rag/ingest.ts`, `src/models/ParentChunk.ts`
- Test: upload a PDF (T6.9) — `{ chunks: N }` comes back, Pinecone gets N vectors, and MongoDB's
  `parentchunks` collection gets the parents. Upload the same PDF again — `{ chunks: 0 }` and no new
  vectors (no re-embedding).
- What & why: Small chunks give precise vector matches, but too little context for the model; big chunks
  give context but fuzzy matches. So each document is split twice with `RecursiveCharacterTextSplitter`:
  parents (~2000 chars, stored in MongoDB) and children (~400 chars, embedded in Pinecone). A search
  matches a child and then returns its whole parent. Every parent's text is hashed with SHA-256; one
  `$in` query finds hashes already stored for the project and those parents are skipped, so re-uploading
  a file costs no embedding calls. All new children go to `addDocuments` together (Cohere batches of 96).

## T6.3 UUID linking
- Files: `src/lib/rag/ingest.ts` (built together with T6.2, which can't store parents without an id)
- Test: in the Pinecone console, each vector's metadata has `parentId` and `source`; a `parentchunks`
  document with `_id` equal to that `parentId` exists in MongoDB.
- What & why: Each parent gets `_id = crypto.randomUUID()` and each of its children stores that id as
  `metadata.parentId` (plus `source`). That id is the link between the two databases: vector search
  returns children, and their `parentId`s tell us which MongoDB parents to load. UUIDs are generated in
  our code, so the link exists before either database write happens.

## T6.4 BM25
- Files: `src/lib/rag/bm25.ts`, `package.json` (`@langchain/community`)
- Test: upload a PDF containing an unusual word or code (e.g. an invoice number), ask about that exact
  code in Execution (T12.3) — the passage is found even when vector search ranks it low.
- What & why: BM25 is the classic keyword-ranking formula used by search engines: it scores documents by
  how often the query's words appear, giving more weight to rare words and less to very long documents.
  LangChain's `BM25Retriever` is available in `@langchain/community`, so we use it instead of writing
  our own. `bm25Search(projectId, query, k)` loads the project's parent chunks from MongoDB when a
  search happens and ranks them. It runs in memory, with no API call.

## T6.5 Contextual compression
- Files: `src/lib/rag/compress.ts`
- Test: ask a question about a long uploaded PDF — when more than 3 passages are found, the server logs
  `[llm] compress ... docs=N` once and the answer is based on the trimmed passages. With 3 or fewer, no
  compress line appears.
- What & why: Retrieved parent chunks are ~2000 characters each, and most of each chunk is usually
  unrelated to the question. `compress(query, docs)` sends all documents, numbered, in *one* small-model
  call and asks for only the relevant sentences under `### <number>` headings; we split the reply back
  per document and drop the empty ones. It is skipped entirely for 3 or fewer docs (not worth the call).
  If the call fails or the model ignores the format, the original documents are used.

## T6.6 WebBaseLoader
- Files: `src/lib/rag/ingest.ts` (`ingestUrl`, `htmlToText`)
- Test: `ingestUrl` is a library function (nothing in the UI calls it yet). Once an agent or route calls
  it with a page URL, Pinecone gets that page's chunks with `source` = the URL, and a second call with the
  same unchanged page embeds nothing.
- What & why: `ingestUrl(projectId, url)` accepts only http/https URLs, loads the page with LangChain's
  `HTMLWebBaseLoader` (15 s timeout, 1 retry) and passes it to `ingestDocuments`, so it gets the same
  parent/child splitting and hash de-duplication as PDFs. That loader returns raw HTML, so a small
  `htmlToText` step removes scripts, styles and tags first; otherwise we'd embed markup instead of content.

## T6.7 Dedupe by parentId
- Files: `src/lib/rag/retrieve.ts`, `src/agent/tools/rag.ts`
- Test: after uploading a PDF, ask the memory agent (Week 9) something from it — the console shows
  `[tool] start search_memory`, one `[embed] cohere query` line, and the answer quotes the PDF.
- What & why: `hybridRetrieve(projectId, query, k = 5)` runs the pipeline in order: vector search for
  children → map to `parentId` → dedupe (several children of one parent often match together) → load
  those parents from MongoDB in vector-rank order → merge with BM25 results, deduping by `parentId` again
  → compress → top k. Vectors find meaning ("cost" ≈ "price"), BM25 finds exact words, so the merge catches
  both. If Pinecone fails, BM25 still answers. The same pipeline is exposed to agents as the
  `search_memory(query)` tool.

## T6.8 Compress daily logs before vectorizing
- Files: `src/agent/memory/MemoryManager.ts` (`archiveDay`, `archivePastDays`), `src/app/api/agents/stream/route.ts`
- Test: chat a fair amount one day (more than ~2 KB of text). On the first message the next day, the server
  logs `[llm] archive-day <date>` and `[embed] cohere ...`, the old file moves to `memory/archive/`, and
  Pinecone has a vector with `source: daily/<date>`. A day with only "hi"/"hello" stays in `daily/`.
- What & why: Raw chat logs are long and repetitive, so embedding them word for word would waste Cohere
  quota and give noisy search results. `archiveDay(date)` skips days under 500 tokens, summarizes the
  day with the small model (max 512 tokens), ingests just the summary through `ingestDocuments` (so the
  hash check still applies), then moves the raw file to `memory/archive/`. The chat route calls
  `archivePastDays()` before answering, so each past day is archived once, only as a result of the user
  sending a message; a failure there is logged and doesn't block the chat.

## T6.9 PDF ingestion
- Files: `src/app/api/rag/upload/route.ts`, `next.config.ts`, `.npmrc`, `package.json` (pdf-parse)
- Test: with the paperclip (T11.6), or from the browser console:
  `const f=new FormData(); f.append('projectId','<id>'); f.append('file', <a PDF File>); fetch('/api/rag/upload',{method:'POST',body:f}).then(r=>r.json())`
  → `{ chunks: N }`. A .txt renamed to .pdf → 400; a 12 MB PDF → 413.
- What & why: The route reads `multipart/form-data` with `req.formData()`, checks size (max 10 MB, 413),
  and checks the file is really a PDF: the name ends in `.pdf` and the first bytes are `%PDF-` (a browser's
  MIME type can't be trusted). LangChain's `PDFLoader` (which uses `pdf-parse`) turns each page into a
  Document; we keep only `source = file name` as metadata and call `ingestDocuments`, which returns the
  number of embedded chunks. `next.config.ts` lists `pdf-parse` in `serverExternalPackages` so Next.js
  doesn't bundle pdf.js (bundling breaks it). `.npmrc` sets `legacy-peer-deps=true` so `npm install` works
  for everyone despite the optional-peer conflict described for T6.4.

**Week 6 complete.**

## T7.1 Canvas
- Files: `src/components/canvas/Canvas.tsx`, `src/components/workspace/Workspace.tsx`, `package.json`
- Test: open a workflow page — the right panel shows a dotted background, three connected nodes, zoom
  controls (bottom left) and a minimap (bottom right). You can pan and zoom.
- What & why: `@xyflow/react` (React Flow v12) draws node graphs: we give it `nodes` (id, position, data)
  and `edges` (source → target) and it handles dragging, zooming and panning. `Background` draws the dot
  grid, `Controls` the zoom buttons, `MiniMap` the overview. Its stylesheet is imported once in the
  component. The nodes are a hard-coded `initialNodes` array for now; Week 8 builds them from the saved
  AgentTree. The canvas needs a parent with a real height, so it fills the Workspace's right section.

## T7.2 Custom node components
- Files: `src/components/canvas/types.ts`, `src/components/canvas/nodes/{InputNode,AgentNode,SubAgentNode,ModelNode,ToolNode}.tsx`,
  `src/components/canvas/Canvas.tsx`
- Test: the canvas shows five different node shapes: a chat-input pill, a "MANAGER CORE" card, a
  "WORKER" card, a round model node and a "TOOL" card. (Edges appear once handles exist, T7.3.)
- What & why: React Flow lets us draw each node `type` with our own React component, registered in the
  `nodeTypes` map. Each component is typed with `NodeProps<...>`, and `types.ts` defines the exact `data`
  each node type carries, so `data.name` etc. are type-checked. The input type is called `inputNode`
  because `input` is a built-in React Flow type. `nodeTypes` is defined outside the component so React
  Flow doesn't re-create node components on every render.

## T7.3 Handles
- Files: `src/components/canvas/types.ts` (`HANDLE`), all five node files, `src/components/canvas/Canvas.tsx`
- Test: the example edges now render, and each starts and ends at the right dot: input's right side →
  manager's left, manager's right → model, manager's bottom → worker's top, worker's bottom → tool's top.
- What & why: `<Handle>` elements are the connection dots on a node. Each has a `type` (source = edges
  go out, target = edges come in), a `position`, and an `id` from the shared `HANDLE` constant, laid out
  exactly as in the task's table. Edges reference `sourceHandle`/`targetHandle` by those ids, which is
  also what T8.7's direction rules check (e.g. a Tool only has a Top target handle, so nothing can leave it).

## T7.4 Positions
- Files: none new — node objects already carry `position: { x, y }` (see `Canvas.tsx`), and T7.8's
  `buildNodes` copies `position` straight from the AgentTree JSON.
- Test: after saving a tree (T8.5), change a node's `position` in the MongoDB document and reload — the node
  appears at exactly those pixel coordinates.
- What & why: React Flow positions nodes in "flow coordinates" (pixels at zoom 1, origin top-left).
  Storing the same numbers in the JSON means what you saved is exactly what you see after reload, with no
  conversion step. Zooming and panning change the view, not the stored positions.

## T7.5 Drag updates
- Files: `src/components/canvas/Canvas.tsx`
- Test: drag a node — it follows the mouse and stays where you drop it; click a node — it gets selected.
- What & why: The canvas switched from React Flow's internal ("uncontrolled") state to our own state with
  `useNodesState` / `useEdgesState`. React Flow reports every drag, select or delete as a list of
  *changes*; `onNodesChange` applies them to our `nodes` array, so our state always has the current
  positions. Owning the state is what makes the next steps possible: editing node data from the right
  panel, marking the tree "unsaved", and saving positions to MongoDB in Week 8.

## T7.6 Node styling
- Files: the five files in `src/components/canvas/nodes/`
- Test: each node type has its own color and icon — input (slate, chat bubble), manager (violet, bot),
  worker (sky, people), model (amber, brain), tool (emerald, wrench); a clicked node gets a ring.
- What & why: Plain Tailwind classes on top of the shadcn tokens (`bg-card`, `text-muted-foreground`), a
  small colored badge with the type label, and a lucide icon, so the node types can be told apart at a
  glance, even in the minimap. React Flow passes `selected` to every custom node; we use it to draw a
  `ring-2` highlight. No theme system, as the task says.

## T7.7 getCenteredRandomPosition
- Files: `src/components/canvas/utils/position.ts`
- Test: used by the right panel's add buttons (T7.9): pan/zoom anywhere, click "Agent" three times — the
  new nodes appear near the middle of what you're looking at, slightly scattered, not stacked.
- What & why: Screen pixels and canvas ("flow") coordinates differ once you pan or zoom. The function
  takes the canvas element's on-screen centre and converts it with React Flow's `screenToFlowPosition`,
  then adds a random offset of up to ±80px on each axis. Without the offset, several new nodes would land
  exactly on top of each other and look like one.

## T7.8 Tree to nodes
- Files: `src/components/canvas/utils/buildNodes.ts`, `src/lib/agentTree/schema.ts` (the T8.1 schema,
  written here because `buildNodes` needs its types)
- Test: used on page load (T8.9). A saved tree with a manager, 2 workers and a few tools renders as a
  tidy top-down tree with nothing overlapping, even if no positions were saved (T12.7).
- What & why: The AgentTree is nested (agents contain `children`), but React Flow wants one flat `nodes`
  array. `buildNodes(tree)` walks the tree recursively and emits, per agent: the agent node, a model node
  to its right, and a row of tool nodes below it; then recurses into the children, plus one chat-input
  node left of the root. Nodes with a saved `position` keep it. Otherwise each subtree first measures
  how wide it needs to be (`subtreeWidth`) and the children are spread side by side under their parent
  using those widths, so sibling subtrees can't overlap. Model/tool ids are derived from the agent id
  (`<agentId>__model`, `<agentId>__tool__<name>`), so they stay stable between loads.

## T7.9 Right panel
- Files: `src/components/canvas/RightPanel.tsx`, `src/components/canvas/Canvas.tsx`
- Test: click "Agent" / "SubAgent" — a node appears near the centre of the view. Type "sheet" in the tool
  search — only the Sheets tools remain; click one to add it. Click an agent node — "Agent Settings" shows
  its name/description/instructions, and typing updates the node on the canvas live. The icon in the
  canvas header hides and shows the panel.
- What & why: The panel is a plain presentational component; all node state stays in `Canvas.tsx`, which
  passes down the selected agent and three callbacks (add agent, add tool, update agent). Editing uses
  `setNodes` with an immutable update of that one node's `data`, so React Flow re-renders it. New nodes
  are placed with `getCenteredRandomPosition` (T7.7), which needs `useReactFlow()`, so the editor is now
  wrapped in a `ReactFlowProvider`. The tool list is static for now; T11.8 switches it to the registry.

**Week 7 complete.**

## T8.1 AgentTree schema
- Files: `src/lib/agentTree/schema.ts` (written in T7.8), `src/models/Project.ts`, `src/services/ProjectService.ts`
- Test: `GET /api/projects/<id>` now includes `agentTree: null` for a new project; after saving (T8.5) it
  contains the tree.
- What & why: The Zod schema is exactly the shape in the task: an `AgentNode` with id, type
  (agent/subagent), name, description, instructions, model `{ provider, name }`, `tools` (names) and
  `children` (more AgentNodes), plus an optional `position`; and `AgentTree = { root, version: 1 }`.
  Because `children` contains AgentNodes, the schema refers to itself; Zod 4 supports that with a getter.
  The TypeScript types are inferred from the schema so they can't drift. The Project model gets
  `agentTree` as `Mixed` (MongoDB stores any JSON); correctness is enforced by Zod before saving. The
  dashboard list query skips `agentTree` so it stays small.

## T8.2 Edge validation
- Files: `src/lib/agentTree/isValidConnection.ts`, `src/components/canvas/Canvas.tsx`
- Test (after T8.6 enables drawing edges): dragging from Input to a Model, or from a Tool/Model to
  anything, shows no connection line snapping and creates nothing; Agent → Worker, Agent → Model,
  Worker → Tool work. Connecting a second agent into a worker that already has a parent is refused.
- What & why: React Flow calls `isValidConnection` while the user drags a new edge; returning `false`
  blocks it. Rules: (1) a table of allowed source → target node types (Input→Agent, Agent→SubAgent,
  Agent/SubAgent→Model, Agent/SubAgent→Tool); (2) it must stay a tree: each node has one parent, each
  agent one model, and the input feeds one root; (3) no cycles: before adding source → target we walk the
  existing edges from target (depth-first with a stack); if we can reach source, the new edge would close
  a loop.

## T8.3 autoConnect
- Files: `src/components/canvas/utils/buildNodes.ts` (`buildEdges`)
- Test: load a saved tree (T8.9) — every node is already wired: input → manager, manager → its model
  (right side), manager → each worker and tool (bottom → top), and each worker → its own model and tools.
- What & why: The AgentTree stores relationships by nesting (`children`, `tools`, `model`), not as edges,
  so edges are generated: Input → root, parent → each child (Bottom "children" handle → Top "in"), each
  agent → its model, each agent → each tool. Workers have only a Bottom source handle, so their model edge
  leaves from the bottom. Edge ids are `source->target`, and node ids come from the same helpers as
  `buildNodes`, so the edges always point at existing nodes. It lives next to `buildNodes` for that reason.

## T8.4 Nested extraction
- Files: `src/lib/agentTree/treeFromCanvas.ts`
- Test: used by Save (T8.5). Build a small tree by hand, save, reload — the same agents, tools, models,
  nesting and positions come back. Saving with the input not connected shows "Connect the chat input to
  an agent before saving."
- What & why: The reverse of `buildNodes` + `buildEdges`. It finds the agent connected to the chat input
  (the root), then recursively follows that agent's outgoing edges: a model node becomes `model`, tool
  nodes become `tools` names, agent/sub-agent nodes become `children` (built the same way). Each agent's
  current `position` (rounded to whole pixels) is saved, so layout changes persist. An agent without a
  model node gets the provider default. Nodes not connected to the tree are left out, and a `visited` set
  guards against loops.

## T8.5 Save to MongoDB
- Files: `src/app/api/projects/[projectId]/tree/route.ts`, `src/services/ProjectService.ts` (`updateTree`),
  `src/components/canvas/Canvas.tsx`, `src/components/workspace/Workspace.tsx`
- Test: click the red "Save" button — "Workflow saved"; the project document in MongoDB now has
  `agentTree`. Sending a bad body (e.g. `{ "version": 2 }`) to the route returns 400 with Zod's
  messages (e.g. which field is missing).
- What & why: The Save button converts the canvas with `treeFromCanvas` and sends it with
  `makeHttpRequest` (PUT). The route never trusts the body: it validates it with `agentTreeSchema` and, on
  failure, returns 400 with `z.prettifyError` (readable lines like `✖ Invalid input → at root.tools`).
  Only a valid tree reaches `ProjectService.updateTree`, which filters by `userId` like every other
  method. The button shows a spinner and is disabled while saving. Messages use `alert` until T8.8
  adds toasts.

## T8.6 Change handlers
- Files: `src/components/canvas/Canvas.tsx`
- Test: drag a node, draw an edge (Agent → Tool), delete something, add a node, or edit a name — an amber
  dot appears on Save. Just clicking (selecting) a node doesn't. After Save, the dot disappears. Nothing is
  saved until you click Save.
- What & why: `handleNodesChange`/`handleEdgesChange` pass React Flow's changes to the state helpers and
  set `isDirty` if any change is a real edit (not `select` or `dimensions`, which React Flow sends just for
  clicking or measuring). `onConnect` is new: it adds the dragged edge with React Flow's `addEdge` (only
  edges that passed `isValidConnection` get here). Adding and editing nodes also mark the tree dirty.
  A successful save clears the flag. There is no autosave, as the task says.

## T8.7 Handle-direction rules
- Files: `src/lib/agentTree/isValidConnection.ts`
- Test: drag from a manager's *bottom* handle to a model node — refused; from its *right* handle — works.
  Drag from the input to anything but an agent's left handle — refused.
- What & why: Checking node types alone would still allow odd wiring, like a manager's model attached
  to its bottom handle. So besides the type table, every new edge must end on the target's `in` handle
  (the only target handle each node has, e.g. Top for Tools) and start from the expected source handle:
  Input → `out` (Right), Agent → Model → `model` (Right), everything else → `children` (Bottom). These are
  the same handles `buildEdges` uses, so drawn and generated edges look identical.

## T8.8 Toasts
- Files: `src/app/layout.tsx`, `src/components/canvas/Canvas.tsx`, `package.json`
- Test: Save a valid tree → green "Workflow saved" toast bottom-right. Disconnect the input and Save →
  red toast "Connect the chat input to an agent before saving." A tree the server rejects → red toast
  with the Zod message.
- What & why: `react-toastify` shows small messages that fade out, instead of blocking `alert()` pop-ups.
  One `<ToastContainer>` in the root layout renders all toasts. The library marks itself `'use client'`,
  so it can sit inside the server layout, and v11 injects its own CSS. The Save handler calls
  `toast.success` / `toast.error`; on a 400 the error text is the Zod message that `makeHttpRequest`
  threw.

## T8.9 Load from DB
- Files: `src/components/canvas/utils/buildNodes.ts` (`applyDBNodes`), `src/components/canvas/Canvas.tsx`,
  `src/components/workspace/Workspace.tsx`
- Test: a new project's canvas shows only the "Chat input" node. Build a tree, Save, reload the page —
  the same tree appears in the same places.
- What & why: The hard-coded example nodes are gone. The Workspace already loads the project (T3.7), so
  it now passes `project.agentTree` to the canvas, and only renders the canvas once the project has
  loaded. `applyDBNodes(agentTree)` validates the stored JSON with the Zod schema and runs
  `buildNodes`/`buildEdges`; if there's no tree (or it no longer matches the schema) it returns just the
  InputNode. It runs once, inside a `useState` initializer, so later re-renders don't reset the canvas
  and throw away unsaved edits.

**Week 8 complete.**

## T9.1 StateGraph
- Files: `src/agent/graph.ts`, `package.json` (`@langchain/langgraph`)
- Test: used by the chat from T9.2 on ("hello" is answered by memoryAgent).
- What & why: LangGraph models a multi-agent system as a graph: nodes are steps (here, whole agents)
  and they share one state object. Our state is `{ messages, projectId, todos }`; `messages` uses
  LangGraph's built-in messages reducer (new messages are appended or merged by id) and `todos` is
  replaced on each update. Two nodes: `memoryAgent` (small model, only `search_memory`: fast and cheap for
  everyday questions) and `agentBuilder` (large model, file tools: for designing workflows). Each node
  builds a LangChain v1 `createAgent` (a ready-made tool-calling loop) and runs it on the current messages.
  The memory context (Memory.md + today's log) arrives through the run config.

## T9.2 Hand-off
- Files: `src/agent/graph.ts`, `src/app/api/agents/stream/route.ts`, `src/lib/llm/factory.ts` (`tags`, `ANSWER_TAG`)
- Test: send "hello" — the console shows `[llm] memoryAgent ...` and a short answer. Send "build me a
  weather agent" — the console shows `[tool] ... transfer_to_agent_builder` (after T9.5) and then
  `[llm] agentBuilder ...`, and the builder's reply streams into the chat (Fig. 23 in PM-1).
- What & why: memoryAgent has a `transfer_to_agent_builder({ task })` tool, and its prompt says to call it
  for any request to create or change agents/workflows. The tool is `returnDirect`, so memoryAgent stops
  right after calling it (no extra LLM call). A router after memoryAgent checks whether the last message
  is that tool's result and goes to `agentBuilder`, otherwise ends. The builder gets the user's messages
  plus the hand-off note, not memoryAgent's internal tool calls. The chat route now runs the graph with
  `streamMode: "messages"` and `recursionLimit: 25`, and forwards only tokens from models tagged
  `conexus:answer` (the two agents), so compression or sub-agent tokens never leak into the chat. Every
  LLM call that reports usage is logged with its node, model and token count.

## T9.3 Sub-agent spawning
- Files: `src/agent/tools/subagent.ts`, `src/agent/graph.ts`
- Test: ask the builder for something with a separate research part, e.g. "build a travel planner and
  first research what tools it needs" — the console shows `spawn_subagent` and the helper's own tool calls;
  its tokens don't appear in the chat, only the builder's summary does.
- What & why: `spawn_subagent(name, instructions, task)` creates a brand-new `createAgent` whose system
  prompt is *only* the given instructions and whose tools are *only* the file tools, runs it on the task,
  and returns its final answer as the tool result. This lets the builder hand off a focused job with a
  clean context. The nesting depth is carried in the run config (`subagentDepth`); at depth 2 the tool
  refuses, so recursion is bounded. Sub-agents use the small model and aren't tagged as answers, so the
  user only sees the builder's reply. The builder's tool list is a typed constant because createAgent's
  overloads can't type an inline array mixing these tool types.

## T9.4 To-do file
- Files: `src/agent/tools/todos.ts`, `src/agent/graph.ts`
- Test: ask the builder to "build me a weather agent" — `workspace/<projectId>/todos.json` appears with
  `pending` steps right away, and the statuses move to `in_progress` / `completed` as it works.
- What & why: A written plan keeps a long agent run on track and lets the user see progress (Week 10 shows
  it live). `write_todos(todos)` validates the list with Zod (`{ id, content, status }`, status
  pending/in_progress/completed) and replaces `todos.json`; `read_todos()` returns it. The builder's
  instructions say to write the plan first and update it as it goes, always sending the full list (simpler
  than patching single items). When the builder finishes, its final list is copied into the graph state's
  `todos`.

## T9.5 Tool middleware
- Files: `src/agent/graph.ts`
- Test: send "hello", then "build me a weather agent" — every tool call from either agent prints a
  `[tool] start …` / `[tool] end … ok in Nms` pair in the server console.
- What & why: The T5.8 `toolMonitoringMiddleware` is passed in `middleware: [...]` to both `createAgent`
  calls. Middleware wraps every tool call of that agent, so neither the agents nor the tools needed any
  changes to get logging (and, in Week 10, live Socket.io events).

## T9.6 Message summarization at 15
- Files: `src/agent/graph.ts`
- Test: give the builder a big job (many tool calls). Once its run passes 15 messages, the console shows an
  extra `[llm]` line for the summary call and the run keeps going with a shorter history.
- What & why: Every tool call adds two messages (the call and its result), so a long builder run grows
  fast, and each new LLM call resends all of them. The installed LangChain has a built-in
  `summarizationMiddleware`, so we use it (as the task asks): `trigger: { messages: 15 }` and
  `keep: { messages: 6 }` summarize the oldest messages with the small model (max 512 tokens) into one
  summary message and keep the last 6 word for word. It is added to both agents next to the monitoring
  middleware. The summary model isn't tagged as an answer, so it never streams to the chat.

## T9.7 Sub-agent returns a filename
- Files: `src/agent/tools/subagent.ts`, `src/agent/graph.ts`
- Test: after a `spawn_subagent` call, `workspace/<projectId>/subagents/<name>-<timestamp>.md` holds the
  helper's full result, the tool result in the console is just `DONE: subagents/...md`, and the builder
  then calls `read_file` on it.
- What & why: A sub-agent's full output can be long; if it came back as the tool result, all of it would
  sit in the builder's message history and be re-sent on every later LLM call. Instead, every sub-agent's
  instructions end with mandatory output rules: write the complete result to a given file
  (`subagents/<slug>-<timestamp>.md`, unique per call) and reply with only `DONE: <filename>`. The builder's
  instructions say to read that file, so it pulls the content in only when (and as much as, thanks to
  `read_file`'s paging) it needs.

## T9.8 Strip transfer tags
- Files: `src/lib/sanitize.ts`, `src/agent/graph.ts`
- Test: "build me a weather agent" — the chat shows only the builder's reply; no "transfer_to_agent_builder",
  "Transferring to the agent builder" or `<tool_call>` text appears in the chat or in the daily log.
- What & why: The hand-off tool's result is never streamed (it isn't model output), but models sometimes
  write routing text themselves. So: (1) `<tool_call>` joins `<think>`/`<transfer>` as a hidden tag,
  which both `stripThinking` and the streaming filter (which shares the tag list) remove, even when split
  across chunks; (2) `stripThinking` also drops whole lines that mention the transfer tool or "transferring
  to the agent builder"; (3) memoryAgent's prompt tells it never to mention the transfer or tool names.

## T9.9 Command routing
- Files: `src/agent/graph.ts`
- Test: same as T9.2 — "hello" ends after memoryAgent; "build me a weather agent" continues into
  agentBuilder.
- What & why: Instead of a separate conditional edge with its own router function, the memoryAgent node
  now decides the next step itself and returns `new Command({ goto, update })`: `goto` is `"agentBuilder"`
  when its last message is the transfer tool's result, otherwise `END`; `update` carries its new messages
  into the state. The routing decision now sits where the information is, in one place. The node is
  added with `{ ends: ["agentBuilder", END] }` so LangGraph knows the possible targets (used for
  validation and graph drawing), and the graph needs no conditional edges.

**Week 9 complete.**

## T10.1 Socket.io server
- Files: `server.ts`, `package.json` (`dev`/`start` scripts, socket.io), `src/lib/socket.ts`,
  `src/agent/middleware/toolMonitoring.ts`, `src/agent/tools/todos.ts`
- Test: `npm run dev` prints `> Conexus ready on http://localhost:3000 (dev, Socket.io on)`. In the browser
  (after T10.2) the Network tab shows a `socket.io` websocket; tool calls produce `tool-start`/`tool-end`
  frames in it.
- What & why: Server-Sent Events only go one way per request; the canvas and to-do list need pushes from
  any running agent, so we use Socket.io. `server.ts` is Next's documented custom-server setup (create the
  Next app, pass every HTTP request to its handler) with a Socket.io server on the same port. Node 26 runs
  the `.ts` file directly (built-in type stripping), so no extra tool is needed. Browsers `join` room
  `project:<id>`; the server first calls our own `/api/projects/<id>` with the socket's cookies, so only
  the project's owner can listen. API code can't import `server.ts`, so the `io` instance is shared through
  `globalThis`, and `emitToProject(projectId, event, data)` sends typed events: `tool-start`/`tool-end`
  from the T5.8 middleware, `update-todos` from `write_todos`, and `node-active` (used from T10.3).

## T10.2 To-dos in chatSlice
- Files: `src/hooks/useProjectSocket.ts`, `src/store/slices/chatSlice.ts`, `src/components/chat/TodoList.tsx`,
  `src/components/chat/ChatPanel.tsx`, `src/components/workspace/Workspace.tsx`
- Test: ask "build me a weather agent" — a "PLAN · 0/4" checklist appears above the chat and ticks off live
  (spinner on the current step, strike-through when done) while the builder works.
- What & why: `useProjectSocket(projectId)` opens one Socket.io connection per workflow page and joins the
  project's room on every (re)connect; it hands the socket to components once connected. `chatSlice` gets
  `todos` and a `setTodos` reducer. ChatPanel listens for `update-todos` and replaces the list with the
  event's payload (the builder always sends the full list, so there is nothing to merge), and removes the
  listener on unmount. `TodoList` reads `todos` from Redux and renders nothing when it's empty.

## T10.3 Execution tab
- Files: `src/components/execution/ExecutionChat.tsx`, `src/components/workspace/Workspace.tsx`,
  `src/agent/executeTree.ts`, `src/app/api/agents/execute/route.ts`, `src/lib/sse.ts`,
  `src/hooks/useChatStream.ts`, `src/app/api/agents/stream/route.ts`, `src/components/chat/ChatPanel.tsx`
- Test: new project → Execution tab says "Save a workflow first". Build and save a tree (root agent with
  `search_memory`) → Execution says "Running <root name>"; ask something and the root agent answers,
  calling tools and asking its sub-agents (`ask_<name>` in the console) when needed.
- What & why: The canvas area now has two tabs; both stay mounted once opened (hidden with CSS), so
  switching tabs keeps canvas edits and a running execution. `ExecutionChat` reloads the saved tree
  each time its tab opens and validates it with the Zod schema. Running a workflow needed a small
  executor (no task names one): `executeTree.ts` turns each AgentTree node into a `createAgent` with that
  node's model, instructions and tools, and wraps every child as an `ask_<child>` tool the parent can
  call (down to depth 2). `POST /api/agents/execute` always loads the tree from MongoDB (never from the
  request) and streams the root agent's answer. The SSE plumbing both chat routes share moved into
  `src/lib/sse.ts` (`sseResponse`, `forwardAnswerTokens`), and `useChatStream` now takes the URL.

## T10.4 update-todos flag
- Files: none changed — `src/agent/tools/todos.ts` (T10.1) is the only place that emits `update-todos`.
- Test: during a builder run, the browser's websocket frames show one `update-todos` per `write_todos` call
  (a handful per run), not hundreds while text streams.
- What & why: Pushing the to-do list on every streamed token would send the same list hundreds of times and
  re-render the checklist constantly. The event is emitted inside `write_todos` right after the file is
  written, so it fires only when the plan actually changes. Tokens travel separately over the SSE stream.

## T10.5 Execution autoscroll
- Files: `src/components/execution/ExecutionChat.tsx`
- Test: run a workflow that gives a long answer — the Execution chat keeps scrolling down with the text.
- What & why: Same approach as T4.9: an empty `bottomRef` div after the last message, and an effect that
  calls `scrollIntoView({ behavior: 'smooth' })` whenever the number of messages or the last message's text
  changes. The effect sits above the component's early returns so hooks always run in the same order.

## T10.6 Spinner per running node
- Files: `src/components/canvas/ActiveNodes.tsx`, `src/components/canvas/Canvas.tsx`, the Agent/SubAgent/Tool
  node files, `src/agent/middleware/toolMonitoring.ts`, `src/agent/executeTree.ts`,
  `src/app/api/agents/execute/route.ts`, `src/lib/socket.ts`, `src/components/workspace/Workspace.tsx`
- Test: run a saved workflow from the Execution tab, then switch to Visual Editor: the root agent shows a
  spinning badge, each tool node spins while its tool runs and stops when it finishes, a worker spins once
  it's asked; all spinners disappear when the answer is complete.
- What & why: The server emits `node-active` for the root at run start, for a child when its `ask_<child>`
  tool runs, and (via the tool middleware, which now knows the current agent from the run config) for a
  tool's canvas node; `tool-end` carries that node id, and `run-done` ends the run. The canvas keeps a
  set of active ids in state: add on `node-active`, remove on `tool-end`, clear on `run-done`. Nodes read
  it through a React context and show a `Loader2` badge. Using context instead of the nodes' `data` means
  running a workflow never touches the saved tree or the unsaved-changes dot.

## T10.7 saveAgentTree tool
- Files: `src/agent/tools/saveAgentTree.ts`, `src/agent/graph.ts`, `src/app/api/agents/stream/route.ts`,
  `src/components/canvas/Canvas.tsx`
- Test: "build me a weather agent" — the builder writes `workspace/<projectId>/agent-tree.json`, calls
  `save_agent_tree`, and the open canvas redraws with the new tree plus an "updated this workflow" toast.
  Reloading the page shows the same tree (it's in MongoDB).
- What & why: The builder produces the workflow as a JSON file, and `save_agent_tree(filename)` turns it
  into the project's saved tree: it reads the file from the workspace (through `resolveSafe`), validates it
  with the T8.1 Zod schema, saves it with `ProjectService.updateTree` (which filters by owner, so the chat
  route now passes `userId` in the run config), and emits `tree-updated`. The canvas listens for that
  event, reloads the project, rebuilds nodes/edges with `applyDBNodes`, clears the unsaved flag and fits the
  view. Any problem is returned as text so the builder can fix the file and retry (T10.8).

## T10.8 Parse agent-written JSON
- Files: `src/lib/agentTree/parse.ts`, `src/agent/tools/saveAgentTree.ts`
- Test: T12.4 — give the builder a broken tree (e.g. `"tools": "web_search"` instead of an array, or JSON
  wrapped in ```` ```json ```` fences). The fences are ignored; the schema error comes back as the tool
  result (e.g. `✖ Invalid input: expected array → at root.tools`), the builder rewrites the file and the
  second `save_agent_tree` call succeeds.
- What & why: Models often wrap JSON in Markdown code fences or add a sentence around it. `stripJsonFences`
  removes the fences and keeps only the text from the first `{` to the last `}` before `JSON.parse`.
  `parseAgentTreeText` then validates with the Zod schema. Instead of throwing, it returns an error string
  (bad JSON, or `z.prettifyError`'s list of exactly which field is wrong and where). The tool hands that
  text back to the agent, which is what lets it repair its own output.

## T10.9 Prompt fixes for JSON
- Files: `src/agent/builderPrompt.ts`, `src/agent/graph.ts`, `src/agent/executeTree.ts` (exports the tool list)
- Test: "build me a weather agent" — the saved tree has `tools` and `children` as arrays everywhere and only
  uses registered tool names; most runs save on the first `save_agent_tree` call.
- What & why: The builder's instructions moved to their own file and now include one complete, valid
  AgentTree (a weather manager with a web-searching worker), built as a typed `AgentTree` object, so the
  example can't drift from the schema. Models copy an example's shape much more reliably than they follow
  a description. Explicit rules cover the usual mistakes: `tools` is always an array, `children` is always
  an array (even `[]`), and only the listed registered tool names may be used (the list is passed in, from
  the executor's tools now and from the registry after T11.8).

**Week 10 complete.**

## T11.1 Google scopes
- Files: `src/lib/auth.ts`, `src/lib/google/client.ts`, `src/app/api/agents/execute/route.ts`,
  `docs/SETUP.md` (section 1b), `docs/BLOCKERS.md`, `package.json` (googleapis, exa-js)
- Test: after the Console steps in SETUP.md 1b, sign out and in — Google's consent screen now lists
  "Send email on your behalf", "View and edit events" and "See, edit… your spreadsheets". Google tools
  (T11.2–T11.4) then work.
- What & why: The Google provider now asks for three extra scopes (Gmail send, Calendar events, Sheets) on
  top of the defaults. `getGoogleClient(userId)` reads the user's Google `refreshToken` from Better Auth's
  `account` collection (the adapter stores `userId` there as an ObjectId) and builds a `googleapis`
  `OAuth2` client with it; googleapis swaps it for short-lived access tokens automatically. Tools know
  the user from the run config (`configurable.userId`), which the Execution route now passes too. Scopes are
  only granted at login, so users must sign in again after this change.

## T11.2 GoogleSheetService
- Files: `src/lib/google/sheets.ts`, `src/agent/tools/google.ts`
- Test: T12.5 — save a workflow whose agent has `sheet_insert_row`, give it a real spreadsheet id, ask it to
  log a row; the row appears in the sheet. `sheet_read_rows` with `Sheet1!A1:C10` returns the rows as
  `a | b | c` lines.
- What & why: The Sheets "service" is two plain functions, one API call each: `insertRow(spreadsheetId,
  sheetName, values[])` uses `values.append` (Google finds the first empty row itself), and
  `readRows(spreadsheetId, range)` uses `values.get`. `USER_ENTERED` makes Google parse numbers and dates as
  if typed by a person. Sheet names are quoted in the A1 range so names with spaces work. They are
  wrapped as the `sheet_insert_row` / `sheet_read_rows` tools with Zod schemas whose descriptions explain
  where to find the spreadsheet id. Reads are capped at 100 rows, and each call logs one `[google]` line.

## T11.3 Gmail send
- Files: `src/lib/google/gmail.ts`, `src/agent/tools/google.ts`
- Test: a workflow agent with `send_email` — "email me@example.com a hello" → the mail arrives from your
  Gmail account, and your Gmail "Sent" folder shows it.
- What & why: Gmail's API takes a complete email in RFC 2822 format (the format mail servers use): header
  lines (`To`, `Subject`, `MIME-Version`, `Content-Type: text/html`), a blank line, then the HTML body,
  with `\r\n` line endings. The subject is RFC 2047-encoded so emoji or Hindi text survive. The whole message
  is base64url-encoded (base64 with URL-safe characters, as Gmail requires) and sent with
  `gmail.users.messages.send({ userId: "me" })`. Safety: the tool's Zod schema only accepts a valid email
  address for `to`, and newlines are removed from the subject so nobody can inject extra headers such as
  `Bcc:`. No inbox reading or drafts, as the task says.

## T11.4 CalendarService
- Files: `src/lib/google/calendar.ts`, `src/agent/tools/google.ts`, `src/agent/executeTree.ts`
- Test: a workflow agent with `create_event` — "book a 30-minute call tomorrow at 3pm with a@b.com" → the
  event appears in your Google Calendar and a@b.com gets an invitation. A tool call with `"3pm tomorrow"` as
  the time is rejected by the schema, and the agent retries with an ISO time.
- What & why: `createEvent(summary, startISO, endISO, attendees?)` inserts into the user's `primary`
  calendar with one `events.insert` call; with attendees, `sendUpdates: "all"` makes Google email them
  invitations. The Zod schema only accepts ISO 8601 date-times *with* a timezone offset
  (`z.iso.datetime({ offset: true })`), checks that the end is after the start, and the description says so
  with an example, so the model gets a precise error it can correct. Workflow agents now also get the
  current date and time in their system prompt, which they need to turn "tomorrow at 3pm" into an ISO time.

## T11.5 Exa search
- Files: `src/agent/tools/webSearch.ts`, `docs/SETUP.md` (`EXA_API_KEY`), `package.json` (exa-js)
- Test: a workflow agent with `web_search` — "what's the weather in Pune today?" → the console shows
  `[exa] search results=3`, and the answer cites real URLs.
- What & why: `web_search(query, numResults = 3)` calls Exa's `search` with `contents.text.maxCharacters:
  500`, so each result comes back with a title, URL and a ~500-character excerpt in one API call (no second
  "fetch page" call). `numResults` defaults to 3 and the schema caps it at 5, per our budget rules: every
  result is text the model has to read, so more results cost more tokens. The Exa client is created once
  and reused. Results are formatted as a numbered list the model can cite.

## T11.6 PDF tool for agents
- Files: `src/agent/tools/rag.ts` (`chat_pdf`), `src/lib/rag/retrieve.ts`, `src/lib/rag/bm25.ts`,
  `src/helpers/makeHttpRequest.ts`, `src/components/chat/ChatPanel.tsx`
- Test: T12.3 — click the paperclip left of the chat input, pick a PDF → toast "file.pdf added (N chunks)".
  In the Execution tab, a workflow agent with `chat_pdf` answers a question from that PDF and names the file.
- What & why: `chat_pdf(question)` is `hybridRetrieve` (T6.7) restricted to uploaded PDFs: an `onlyPdfs`
  flag keeps only sources ending in `.pdf` in the vector results (asking Pinecone for more candidates to
  make up for the filtering), and BM25 loads only PDF parents from MongoDB. Archived chat summaries and web
  pages don't mix into PDF answers. The paperclip is a hidden `<input type="file">` opened by an icon
  button; the file goes to `POST /api/rag/upload` as `FormData`. `makeHttpRequest` now passes `FormData`
  through unchanged (the browser sets the multipart header), so the upload still uses the shared helper.

## T11.7 Image reader
- Files: `src/agent/tools/readImage.ts`, `src/lib/llm/factory.ts` (`getVisionModel`), `docs/SETUP.md`
  (`LLM_VISION_MODEL`)
- Test: a workflow agent with `read_image` — "what's in this picture? https://…/photo.jpg" → the console shows
  `[llm] read_image …` and the agent describes the image (including any text in it).
- What & why: `read_image(url, question?)` downloads the image with `fetch` (http/https only, 15 s timeout,
  must be `image/*`, max 5 MB), converts the bytes to base64 and sends them as a `data:` URL inside an
  OpenAI-style `image_url` content block, which Fireworks' OpenAI-compatible API accepts. The model comes
  from the factory like every other model (`maxRetries: 1`, 512-token cap). It is always a Fireworks model
  because Cerebras doesn't host vision models. The tool returns plain text, so any agent (even one on a
  text-only model) can "see" images through it.

## T11.8 Tool registry
- Files: `src/agent/tools/registry.ts`, `src/agent/tools/toolNames.ts`, `src/lib/agentTree/schema.ts`,
  `src/lib/agentTree/treeFromCanvas.ts`, `src/agent/executeTree.ts`, `src/agent/graph.ts`,
  `src/components/canvas/RightPanel.tsx`
- Test: the right panel lists exactly the 13 registered tools. Saving a tree whose agent lists
  `"fly_to_moon"` is rejected with a Zod message listing the allowed names (also T12.6).
- What & why: `TOOL_REGISTRY: Record<ToolName, StructuredTool>` maps every tool name to its LangChain tool:
  search_memory, chat_pdf, read_image, web_search, send_email, create_event, sheet_insert_row,
  sheet_read_rows and the fs tools. The registry imports server-only code, so the names also live in a tiny
  client-safe `TOOL_NAMES` list, and the registry's type forces the two to match exactly (a missing or
  extra tool is a TypeScript error). Everything reads from that one source: the schema (`tools` is now
  `z.enum(TOOL_NAMES)`), the right panel's list, the builder's prompt, `treeFromCanvas` (a clear error for an
  unknown tool node), and the executor, which now looks tools up in `TOOL_REGISTRY` instead of its own
  temporary list.

## T11.9 Auth error fallback
- Files: `src/agent/tools/google.ts`
- Test: revoke Conexus's access at myaccount.google.com → Security → Third-party access (or delete the
  `refreshToken` from your `account` document), then run a workflow that sends an email — the agent replies
  that Google access expired and you should sign in again; the server doesn't crash.
- What & why: When a refresh token is revoked or expired, Google answers `invalid_grant` or HTTP 401. A raw
  error would stop the run or show the user a stack trace. All Google tools share one `errorText` helper,
  which now recognises these auth failures (401 in `code`/`status`/`response.status`, `invalid_grant`, or
  no stored refresh token) and returns exactly "Google access expired — ask the user to sign in again." The
  agent reads that like any tool result and tells the user what to do. Other errors are still returned
  with their message.

**Week 11 complete.**

## T12.1 Skill files
- Files: `skills/agent-tree-format.md`, `skills/tool-selection.md`, `src/agent/builderPrompt.ts`
- Test: ask for "a workflow that answers from my PDF and emails me a summary" — the builder picks
  `chat_pdf` + `send_email` (from the tool-selection table) and keeps the tree small with clear descriptions.
  Editing a skill file and restarting the server changes the builder's behaviour without touching code.
- What & why: Skills are plain Markdown files of know-how for the builder: how to structure a tree
  (one manager, few workers, tools on the agent that uses them, good ids/names/descriptions) and which
  tool fits which need. `builderPrompt.ts` reads every `skills/*.md` once when the module first loads
  (`readdirSync` + `readFileSync`, sorted by name) and appends them to the builder's instructions. Keeping
  this guidance in Markdown means the team can improve the builder by editing text, not code. The files
  are kept short because they're sent with every builder call.

## T12.2 Prompt Master
- Files: `skills/prompt-master.md`, `src/agent/builderPrompt.ts`
- Test: after the builder saves a tree, click each agent on the canvas — its Instructions (right panel)
  read as role → goal → tools by exact name → output format → constraints, in a few short sentences, with
  the user's concrete values (sheet id, email) filled in.
- What & why: A generated agent is only as good as its system prompt. `prompt-master.md` is our checklist
  for writing one: role, goal, tools (only its own, by exact name), output format, constraints; plain
  words, concrete values, under ~120 words, plus a worked example. It's loaded like every skill (T12.1),
  and the builder's AgentTree rules now say explicitly to follow it for every agent's `instructions`.

## T12.3–T12.9 Test checklist
- Files: `docs/TEST_PLAN.md`
- Test: follow `docs/TEST_PLAN.md` top to bottom and fill in each **Result** line.
- What & why: One manual test per requirement (PDF in Execution, self-repair after a Zod error, real Google
  Sheet row, registry check, no-overlap layout, email + calendar from one prompt, end-to-end with 5 agent
  types), each with exact steps, the prompts to type, what to see in the UI and in the server console, and
  an empty Result line. Every result says "not run yet" because Claude Code wasn't allowed to run the app
  or call APIs. T12.6 needed no new code: the schema only accepts `TOOL_NAMES`, the registry's type must
  match that list, and both the save route and `save_agent_tree` validate with the schema; the test plan
  shows how to see the 400. No Jest/Playwright, as the task says.

**Week 12 complete.**

## Update: home page, sign-in fix
- Files: `src/app/(public)/page.tsx` (new home page), `src/components/auth/GoogleSignInButton.tsx`,
  `src/app/(private)/layout.tsx`, `src/components/layout/Navbar.tsx`, `next.config.ts`;
  removed `src/app/page.tsx` and `src/app/(public)/login/`
- Test: open http://localhost:3000 — a minimal product page (headline, three steps, "Sign up with Google" /
  "Log in"). No Next.js button in the bottom-left corner. If sign-in can't start, a red toast shows why.
  Logged in, the home page shows "Open your projects". Visiting `/dashboard` logged out goes back to `/`.
- What & why: `/` used to redirect to `/dashboard`, which bounced logged-out users to `/login`. Now `/`
  is the home page itself and replaces the login page (both buttons start the same Google flow; the first
  sign-in creates the account). The sign-in button used to ignore Better Auth's returned error, so a
  failure looked like "nothing happened"; it now shows a spinner while starting and a toast with the error.
  `devIndicators: false` hides the Next.js dev-tools button.

## Update: sign-in robustness, livelier home page
- Files: `server.ts`, `src/components/auth/GoogleSignInButton.tsx`, `src/app/(public)/page.tsx`
- Test: `npm run dev`, open http://localhost:3000, click "Sign up with Google" — the browser goes to Google.
  If it can't, a red toast says why (and the server terminal has Better Auth's log line).
- What & why: `server.ts` now creates the HTTP server first and passes it to `next({ httpServer })`, and
  Socket.io uses `destroyUpgrade: false`. By default Socket.io closes every websocket that isn't its own
  after 1 s, which could cut Next's dev (hot-reload) connection and keep reloading the page, so clicks
  seemed to do nothing. The sign-in button also catches network errors now, so it can't get stuck
  silently. The home page lost its footer and gained a soft gradient glow, a gradient headline and icon cards.

## Update: Stop button, delete project
- Files: `src/hooks/useChatStream.ts`, `src/lib/sse.ts`, `src/app/api/agents/stream/route.ts`,
  `src/app/api/agents/execute/route.ts`, `src/components/chat/ChatPanel.tsx`,
  `src/components/execution/ExecutionChat.tsx`, `src/services/ProjectService.ts`,
  `src/app/api/projects/[projectId]/route.ts` (DELETE), `src/store/slices/projectSlice.ts`,
  `src/components/dashboard/ProjectCard.tsx`, `src/components/dashboard/ProjectList.tsx`
- Test: send a long request and click the square Stop button (chat) or "Stop" (Execution) — the answer stops
  where it is and the terminal logs `[sse] run stopped by the user`. On the dashboard, hover a card, click the
  trash icon, confirm — the card disappears; reloading doesn't bring it back.
- What & why: Stop uses an `AbortController`: aborting cancels the browser's `fetch`, the server's
  `req.signal` fires, and that signal is passed to the LangGraph run, so the agents stop too (no more LLM
  calls). `sseResponse` stops writing once the browser has cancelled. Delete removes the project (only the
  owner's), then its workspace folder, its `ParentChunk` documents and its Pinecone namespace, so no orphaned
  data is left. A browser confirm dialog prevents accidental deletes.
