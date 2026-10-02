# Decisions

Small choices made where a task was unclear. Each entry: task, decision, reason.

- **T1.1** Added `src/app/page.tsx` that redirects `/` to `/dashboard`. The default create-next-app
  home page was removed, and without this `/` would be a 404.
- **T1.1** Page/layout props are typed by hand (`params: Promise<{ projectId: string }>`) instead of the
  generated `PageProps`/`LayoutProps` helpers, because those only exist after `next dev`/`next build`
  generates types, and we only run `tsc` while building.
- **T1.1** `.gitignore` ignores `/workspace/` (runtime agent files per project) and un-ignores `.env.example`.
- **T1.1** `.gitignore` excludes `docs/*.pdf` (one is 228 MB, over GitHub's 100 MB file limit) and
  `.claude/settings.local.json` (personal permission settings).
- **T1.3** `shadcn init` (radix base, neutral colors) added its own dependencies: `radix-ui`,
  `class-variance-authority`, `cn` (shadcn's class merger, replaces clsx + tailwind-merge),
  `tw-animate-css`, `shadcn` (for its Tailwind CSS file) and `lucide-react`. These count as
  "shadcn/ui + its radix deps". The generated `.dark` CSS variables are left as generated; there is no toggle.
- **T2.1** Better Auth's MongoDB adapter needs a MongoDB driver `Db`. We create it with
  `mongoose.mongo.MongoClient` (the driver bundled inside Mongoose) instead of adding the `mongodb` package.
  No `client` is passed to the adapter, so it doesn't use transactions (works on any MongoDB, including
  a standalone local server).
- **T2.1** The "Continue with Google" button lives in its own small client component
  (`src/components/auth/GoogleSignInButton.tsx`) so the login page can stay a Server Component.
- **T2.1** The private layout passes the user's `name` and `image` to the Navbar as props, so the avatar
  shows the Google picture without an extra client-side session request.
- **T3.1** `src/store/index.ts` exports `makeStore()` (which calls `configureStore`) instead of a single
  store object. This is Redux's recommended setup for the Next.js App Router: the server renders for many
  users, so each browser gets its own store, created once in `StoreProvider` (T3.9).
- **T3.2** The "creating" state for the New Project button (T3.5) is local component state, not a slice
  field, so the slice state stays exactly `{ items, isPending, error, hasMore }` as the task says.
  `isPending` is only for loading the list.
- **T3.3** `hasMore` is computed by asking the database for `limit + 1` projects: if the extra one exists,
  there is another page. This avoids a separate `countDocuments` query.
- **T3.3** The "Load more" button is added together with the Redux-driven list in T3.4, because the
  dashboard still used the hard-coded array during T3.3.
- **All tasks** No `.env.example` file. The team keeps all secrets in their own `.env.local` and asked
  for no other env file, so the list of variable names (no values) lives in `docs/SETUP.md` section 2
  instead. This replaces the `CLAUDE.md` rule to keep `.env.example` in sync.
- **T4.1** Model env layout: `LLM_SMALL_MODEL` and `LLM_LARGE_MODEL` are model names, and `LLM_PROVIDER`
  ("fireworks" or "cerebras", default fireworks) says which provider hosts them. `FIREWORKS_MODEL` and
  `CEREBRAS_MODEL` are the per-provider defaults the task asks for, used when an AgentTree node names a
  provider but no model. Temperature is 0.2 for every model.
- **T4.7** `chatSlice` has one extra reducer, `setStreaming(boolean)`, because nothing else could change
  `isStreaming`. The chat UI lives in a new `src/components/chat/ChatPanel.tsx` so `Workspace.tsx` stays
  about layout.
- **T5.1/T5.2** Tools are shared objects (the T11.8 registry is a plain `Record<string, StructuredTool>`), so
  they get the project from the LangChain run config: `invoke(..., { configurable: { projectId } })`.
  `getWorkspaceRoot` also rejects a `projectId` that isn't a 24-hex ObjectId.
- **T5.9** After summarizing, the older entries are removed from today's `.md` file, so the chat panel
  (which reads the daily files) no longer shows them after a reload; their content lives on as the
  summary in `Memory.md`. The newest 6 entries are always kept word for word.
- **T6.1** Installed `@langchain/cohere`, `@langchain/pinecone`, `@pinecone-database/pinecone` (approved)
  and `@langchain/textsplitters`. The last one isn't named in the approved list, but T6.2 requires
  `RecursiveCharacterTextSplitter`, which LangChain v1 moved into that package (it is no longer in
  `langchain` itself).
- **T6.1** `CohereEmbeddings` uses `batchSize: 96` (Cohere's per-request maximum) so an ingest of up to
  96 child chunks is one API call.
- **T6.2** The two hash rules in the task ("skip any parent whose hash is stored" and "hash each source's
  content") are covered by one check: every parent's text is hashed and compared with the project's stored
  hashes. Re-ingesting an unchanged source produces the same parents, so all of them are skipped; a
  changed source only embeds the parents that changed. `ParentChunk.hash` has one meaning (hash of `text`).
- **T6.2** Chunk overlap: 200 characters for parents, 50 for children, so a sentence cut at a boundary
  still appears whole in one chunk.
- **T6.4** `@langchain/community` was installed with `--legacy-peer-deps`: one of its *optional* peer
  integrations (`@browserbasehq/stagehand`) wants zod 3, which conflicts with our zod 4. We don't use that
  integration. npm also marks `@langchain/community@1.1.29` as deprecated (LangChain is moving community
  integrations to a new repo); it is on our approved list and still works, and we only use its BM25
  retriever and document loaders.
- **T6.6** The web loader is `HTMLWebBaseLoader` from `@langchain/community`. LangChain's other web loader
  (`CheerioWebBaseLoader`) needs `cheerio`, which isn't approved. `HTMLWebBaseLoader` returns raw HTML, so
  a ~15-line regex `htmlToText` turns it into plain text before splitting.
- **T6.7** Vector search asks Pinecone for `2k` children (several usually share a parent), and at most
  `2k` merged parents go into compression; the final result is the top `k`. This keeps the compression
  prompt small while still following the task's order (compress, then top k).
- **T6.7** RAG results are *not* added to every chat's system prompt automatically (T5.7's "later" layer).
  That would spend a Cohere query embedding (and maybe a compression LLM call) on every message, even
  "hello". Instead agents call the `search_memory` tool when they need it, which follows the
  "LLM calls only on explicit user action" budget rule.
- **T6.8** The task doesn't say *when* `archiveDay` runs. It runs for every daily log older than today when
  the user sends a chat message (`archivePastDays()` in the stream route): no timers, no background jobs, and
  only on a user action. Days under 500 tokens are left in `daily/` untouched. Archived days disappear from
  the chat panel's history (it reads `daily/` only); their summaries are searchable with `search_memory`.
- **T6.9** Added `.npmrc` with `legacy-peer-deps=true`. Without it every `npm install` (including a fresh
  clone) fails on `@langchain/community`'s optional stagehand peer (zod 3 vs our zod 4).
- **T6.9** Added `serverExternalPackages: ["pdf-parse"]` to `next.config.ts` (pdf-parse's recommended
  Next.js setup). This couldn't be verified without running the app; see BLOCKERS.md.
- **T8.2** Besides the task's type rules and the cycle check, `isValidConnection` enforces the three rules
  that make the canvas convertible back into a tree (T8.4): one parent per node, one model per agent, one
  root agent under the input. SubAgent → SubAgent is rejected, as the task lists only Agent → SubAgent.
- **T10.1** `server.ts` runs with plain `node server.ts`: Node 26 strips TypeScript types itself, so no
  `tsx`/`ts-node` package is needed. The `start` script uses `NODE_ENV=production node server.ts`, which works
  in macOS/Linux shells; on Windows `cmd` set `NODE_ENV` separately.
- **T10.1** Socket rooms are protected: `join` is only accepted if `GET /api/projects/<id>` succeeds with the
  socket's own cookies (same session + ownership check as the rest of the API), because tool events can
  contain user data such as email arguments.
- **T10.1** Extra events beyond the task list: `run-done` (so the UI can clear spinners, T10.6) and
  `tree-updated` (T10.7). Both are named in later tasks.
- **T10.3** No task describes how a saved tree is *run*, but T10.3/T12.3/T12.9 need it. Simplest design
  that fits the tree: every node becomes a LangChain `createAgent` (its model, instructions, tools), and its
  children become tools named `ask_<child name>` that run the child and return its answer. Only the root's
  tokens stream to the user. Children deeper than depth 2 are unreachable (same limit as T9.3). Unknown tool
  names are skipped with a console warning (T12.6 rejects them at save time anyway).
- **T10.3** The Execution chat is not saved to the daily memory log (it is the workflow talking, not the
  Conexus assistant). The last 20 messages of the tab's conversation are sent with each run.
- **T10.3** `src/lib/sse.ts` now holds the SSE response + token-forwarding code used by both
  `/api/agents/stream` and `/api/agents/execute`, instead of copying ~40 lines into the second route.
- **T4.1** Fireworks uses the official `@langchain/fireworks` package (it wraps Fireworks' OpenAI-compatible
  API, so npm also installs `@langchain/openai` as its dependency). `npm audit` reports a moderate `uuid`
  issue inside `@langchain/cerebras`; it only affects code that passes its own buffer to `uuid`, which
  LangChain doesn't do, and there is no fixed version yet.
- **UI colours** No gradients and no purple/violet anywhere (team preference). One theme for the whole app: the
  accent is a pastel mint green (dark-green text on it), set once as `--primary` in `globals.css`; canvas nodes: manager = primary, worker = sky,
  model = amber, tool = rose. The manager node uses the
  neutral `primary` colour.
- **Home page update** `/login` was removed: the home page (`/`) holds sign-up/log-in. "Sign up" and "Log in"
  are the same Google OAuth flow (Better Auth creates the user on first sign-in), shown as two buttons as
  requested. Logged-out users of private pages are sent to `/`.
- **Product errors** Users never see technical errors. API routes send only friendly messages
  (`withHeaderHandler` → "Something went wrong. Please try again."; `badRequest` logs Zod details and returns a
  plain sentence); the SSE stream sends a plain apology; `makeHttpRequest`/`useChatStream` turn network failures
  into "Can't reach Conexus right now..."; `src/app/error.tsx` replaces crashed pages with a calm "Try again"
  page. All technical details go to `console.error` (server terminal or browser console).
- **Unreachable database** Pages check the session with `getSessionSafely` (signed out on failure) and MongoDB
  gives up after 5 s (`serverSelectionTimeoutMS`) instead of 30 s. `server.ts` was renamed to `server.mts` so
  Node knows it is an ES module (removes the MODULE_TYPELESS_PACKAGE_JSON warning).
