# Blockers

Things Claude Code could not do or check itself. The code is written for all of them; these steps are
needed before the feature works.

1. **Google OAuth client (T2.2).** Create the OAuth client in Google Cloud Console and put
   `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` in `.env.local`. Steps: `docs/SETUP.md` section 1.
2. **`.env.local` variable names.** Claude Code was not allowed to open `.env.local`, so it could not check
   that your variable names match what the code reads. Compare `.env.local` with the table in
   `docs/SETUP.md` section 2 (names only) before running the app.
3. **Pinecone index (T6.1).** The code never creates indexes. Make sure the index named in
   `PINECONE_INDEX_NAME` exists with **dimension 1024** and **metric cosine** (matches `embed-english-v3.0`).
4. **PDF parsing untested (T6.9).** `pdf-parse` v2 loads pdf.js at runtime. `next.config.ts` marks it as a
   server-external package, which is the documented fix, but nobody has run it yet. If the first PDF
   upload fails with a pdf.js "worker" or "module not found" error, tell Claude Code the exact error.
5. **Socket.io + Next dev untested (T10.1).** API routes reach the Socket.io server through `globalThis.io`,
   which works when Next runs its route handlers in the same Node process as `server.mts` (the normal
   custom-server setup). If live updates never arrive (no `tool-start` frames in the browser's websocket)
   while the console shows `[tool] start ...`, tell Claude Code; the fallback is emitting through a small
   internal HTTP endpoint on the server. Also: use `npm run dev` (not `next dev`), otherwise there is no
   Socket.io server at all.
6. **Google APIs + new scopes (T11.1).** In Google Cloud Console enable the Gmail, Calendar and Sheets APIs
   and add the three scopes to the consent screen (`docs/SETUP.md` section 1b). Then every team member must
   sign out and sign in again so the stored refresh token includes them.
7. **Nothing has been run (all tasks).** Per CLAUDE.md, Claude Code only ran `npm run lint` and
   `npx tsc --noEmit` (both clean after every task). No page, API route or LLM/API call has been executed.
   Use `docs/TEST_PLAN.md` for the first real run.
