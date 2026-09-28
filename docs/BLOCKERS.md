# Blockers

Things Claude Code could not do or check itself. The code is written for all of them; these steps are
needed before the feature works.

1. **Google OAuth client (T2.2).** Create the OAuth client in Google Cloud Console and put
   `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` in `.env.local`. Steps: `docs/SETUP.md` section 1.
2. **`.env.local` variable names.** Claude Code was not allowed to open `.env.local`, so it could not check
   that your variable names match what the code reads. Compare `.env.local` with the table in
   `docs/SETUP.md` section 2 (names only) before running the app.
3. **Pinecone index (T6.1).** The code never creates indexes. Make sure the index named in
   `PINECONE_INDEX` exists with **dimension 1024** and **metric cosine** (matches `embed-english-v3.0`).
4. **PDF parsing untested (T6.9).** `pdf-parse` v2 loads pdf.js at runtime. `next.config.ts` marks it as a
   server-external package, which is the documented fix, but nobody has run it yet. If the first PDF
   upload fails with a pdf.js "worker" or "module not found" error, tell Claude Code the exact error.
