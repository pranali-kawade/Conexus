# Conexus — Autonomous Multi-Agent Orchestration System

Name: from Latin *cōnexus*, "a connection, joining together, combination". The project was previously
called **Knit**; the docs in `/docs` still use that name. Treat "Knit" in the docs as "Conexus" and use
Conexus everywhere in code, UI text, and package names.

Final-year B.Tech AI-DS project (MGM-JNEC), 3-person team. A "Prompt-to-Agent" web platform:
the user describes a business need in plain English, and the system:
1. generates a multi-agent **AgentTree (JSON)**
2. renders it on a React Flow canvas
3. saves it
4. executes it with real tools (Gmail, Sheets, Calendar, Exa, PDFs)

## THE TASK LIST IS THE SPEC
`docs/TASKS.md` has every task (T1.1 … T12.9), each with Build / Files / Done when / Don't.
**Build ALL tasks in order, T1.1 through T12.9, in one continuous run. Do not stop to ask for
confirmation between tasks. We will review everything at the end.** For each task, build only what
that task says. This is a student project that we must be able to
explain line by line in our reviews, so simple and readable beats clever and "scalable".

## Anti-over-engineering rules (follow strictly)
- Don't add features, files, abstractions or config that the task doesn't mention.
- No "for the future" code: no base classes, generic repositories, plugin systems, DI containers,
  or strategy patterns (unless the task names the pattern, e.g. Singleton ProjectService).
- No new npm packages beyond the approved list below without asking first.
- No Docker, CI, monorepo, tests frameworks, i18n, analytics, or logging libraries unless asked.
- Prefer one small file over several tiny ones. Prefer plain functions over classes.
- Don't refactor or restyle code from earlier tasks unless the current task requires it.
- If a task is unclear, pick the simplest option that matches the task text, write the decision in
  `docs/DECISIONS.md`, and keep going. Don't stop to ask.

## API BUDGET RULES (our keys have strict free-tier limits: treat every call as expensive)
### While building (you, Claude Code)
- **Do NOT run the application.** Never run `npm run dev`, `npm start`, `npm run build`, `next build`,
  `node`/`tsx server.ts`, or any script that executes app code.
- **Do NOT use the API keys.** Keys are already in `.env.local`. Don't open, print, or copy that file.
  Only reference variables through `process.env.X`, and list the variable names (no values) in
  `.env.example`.
- Never call Fireworks, Cerebras, Gemini, Cohere, Pinecone, Exa, Gmail, Sheets, Calendar or MongoDB
  from the terminal (no curl, no test scripts, no seed scripts, no "quick tries").
- **No mock mode.** Don't build fake/mock LLM responses, fake embeddings, mock services, stubs, canned
  tool responses, or a `USE_MOCKS`/"demo mode" flag. Write only the real implementation.
- Allowed commands: `npm install` / `npx shadcn add` (approved packages only), `npm run lint`,
  `npx tsc --noEmit`, and `git`. Nothing else that runs code.
- We run and test the real app ourselves at the end, using `docs/TEST_PLAN.md`.

### In the app's code (runtime frugality)
- Every LLM call:
  - Set `maxRetries: 1`, since LangChain's default retries burn quota on errors.
  - Set `maxTokens`: chat 1024, summaries/compression 512, AgentTree generation 4096. Keep temperature low.
- Model choice:
  - memoryAgent, summaries and compression use the cheap model from env (`LLM_SMALL_MODEL`)
  - Only agentBuilder uses the larger model (`LLM_LARGE_MODEL`)
- LLM calls only happen on an explicit user action (Send / Run). Never on page load, in useEffect,
  on autosave, or in any loop without a hard cap.
- LangGraph runs use `recursionLimit: 25`. Sub-agent depth is max 2.
- Embeddings:
  - Only on PDF upload, URL ingest, or day archive
  - Batch the chunks in one call
  - Store a SHA-256 hash on `ParentChunk` and skip text that is already embedded; never re-embed on read
- Retrieval `k` defaults to 5. Contextual compression (T6.5) runs only when more than 3 docs come back.
- Exa `numResults` defaults to 3 (max 5).
- Summarization only at the thresholds in TASKS.md (8k tokens / 15 messages). Skip archiving a day
  whose log is under 500 tokens.
- Google APIs: one call per tool invocation; no polling.
- After each external API call, `console.log` one line (service, model, tokens if the response metadata
  has them) so we can see what is consuming quota.

## Approved dependencies
next, react, typescript, tailwindcss, shadcn/ui (+ its radix deps), lucide-react, better-auth,
mongoose, @reduxjs/toolkit, react-redux, zod, langchain, @langchain/core, @langchain/langgraph,
@langchain/community, provider packages for Fireworks / Cerebras / Cohere / Pinecone,
@pinecone-database/pinecone, react-markdown, remark-gfm, @xyflow/react, react-toastify,
socket.io, socket.io-client, glob, googleapis, exa-js, pdf-parse

## Code quality (we test only at the end, so get it right the first time)
- Zero TypeScript errors and zero ESLint errors after every task. No `any`, no `@ts-ignore`,
  no `eslint-disable` to hide problems.
- Check the installed package's types/docs (in `node_modules`) before using any library API.
  Don't guess function names or import paths, especially for LangChain, LangGraph, Better Auth,
  @xyflow/react and Next.js 16.
- Every async call that can fail has try/catch with a clear error message; API routes return proper
  status codes.
- Re-read each file after writing it and check imports, types and env variable names match
  `.env.example`.

## Stack & conventions
- Next.js 16 App Router, TypeScript, `src/` dir, alias `@/*` → `src/*`
- Route groups: `(public)` = login, `(private)` = dashboard, `/workflows/[projectId]`
- API routes wrapped as `withHeaderHandler(withAuth(handler))`
- Frontend API calls go through `src/helpers/makeHttpRequest.ts` (except the SSE stream)
- Validate all API input with Zod
- Agents only touch files inside `workspace/<projectId>/` (path traversal is rejected)
- Secrets live in `.env.local`; keep `.env.example` in sync; never commit keys
- LLM calls use LangChain; check the docs of the installed version instead of guessing APIs

## Continuous-run workflow (repeat for every task, never pause)
1. Build the task.
2. Run `npm run lint` and `npx tsc --noEmit` (the only checks allowed); fix every error before moving on.
3. `git commit -m "T<x.y>: <short title>"`, one commit per task.
4. Append to `docs/PROGRESS.md`: task id, files changed, how to test it (from "Done when"), and a
   4–6 line plain-English explanation of what was built and why.
5. Tick the week below when all its tasks are done, then go straight to the next task.

If something blocks a task (missing API key, a manual Google Console step, a service you can't reach):
- Write the full real implementation anyway (no stubs or mocks), so it works once the config exists.
- Log it in `docs/BLOCKERS.md` with exactly what we need to do.
- Continue with the next task. Never stop the run because of a blocker.

If the context gets long, re-read this file and `docs/PROGRESS.md` to find where you are, then continue.

At the very end: a final summary listing everything in BLOCKERS.md, and step-by-step instructions to
run and demo the whole app.

## Progress
- Month 1: [x] W1  [x] W2  [x] W3  [x] W4
- Month 2: [ ] W5  [ ] W6  [ ] W7  [ ] W8
- Month 3: [ ] W9  [ ] W10 [ ] W11 [ ] W12