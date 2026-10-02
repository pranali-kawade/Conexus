# Test plan (manual)

Claude Code was not allowed to run the app or call any API, so **none of these tests have been run yet**.
Run them in order after the setup below, and fill in each **Result** line (✅ pass / ❌ fail + what happened).
If a test fails, copy the server console output (the `[llm]`, `[tool]`, `[embed]`, `[google]` lines) into
the result.

## Before you start

1. `.env.local` has every variable in `docs/SETUP.md` section 2 (compare names only).
2. Google Console steps in `docs/SETUP.md` sections 1 and 1b are done; you have signed out and in again.
3. The Pinecone index exists: dimension 1024, metric cosine.
4. `npm install` then `npm run dev` (not `next dev`: Socket.io lives in `server.mts`).
   The console prints `> Conexus ready on http://localhost:3000 (dev, Socket.io on)`.
5. Log in at http://localhost:3000, create a project with "+ New Project".
6. Have ready: a small text PDF (not a scan), a Google Sheet you own (copy its id from the URL
   `docs.google.com/spreadsheets/d/<id>/edit`), a second email address you can check.

Tip: keep the browser's DevTools → Network → WS (websocket) tab open to see live `tool-start`,
`node-active`, `update-todos` events.

---

## T12.3 — PDF question in Execution

**Steps**
1. In the chat panel, click the paperclip and pick your PDF. Expect a toast: `<file>.pdf added (N chunks)`.
2. In the chat, send: *"Build me an agent that answers questions from my uploaded PDF."*
   Wait until the canvas redraws with the new tree (toast "The agent builder updated this workflow").
   Check that an agent in the tree has the `chat_pdf` tool.
3. Open the **Execution** tab and ask a question whose answer is only in the PDF.

**Expected**: the console shows `[tool] start chat_pdf`; the answer uses the PDF's content and names the
file. Uploading the same PDF again says "was already uploaded" (no re-embedding).

**Result**: _not run yet_

---

## T12.4 — Builder fixes a broken tree after a Zod error

**Steps**
1. In the chat, send:
   *"Save this exact workflow first, even if it is wrong, then fix it if saving fails:
   {"version":1,"root":{"id":"a","type":"agent","name":"Helper","description":"d","instructions":"i",
   "model":{"provider":"fireworks","name":""},"tools":"web_search","children":null}}"*
2. Watch the console.

**Expected**: the first `save_agent_tree` call returns an error listing `tools` (expected array) and
`children` (expected array); the builder rewrites `agent-tree.json` and the next `save_agent_tree` call
succeeds; the canvas redraws.

**Result**: _not run yet_

---

## T12.5 — Execution writes a row to a real Google Sheet

**Steps**
1. In the chat: *"Build a workflow that logs expenses to my Google Sheet `<your sheet id>`, tab `Sheet1`,
   columns Date, Item, Amount."*
2. Execution tab: *"Log 120 rupees for coffee today."*

**Expected**: console shows `[tool] start sheet_insert_row` and `[google] sheets.values.append`; a new row
appears in the sheet. The canvas (Visual Editor tab) shows a spinner on the tool node while it runs.
If Google access is missing/expired, the agent says "Google access expired — ask the user to sign in again."

**Result**: _not run yet_

---

## T12.6 — Every tool in a saved tree exists in TOOL_REGISTRY (automated check)

The check is automatic: the AgentTree schema only accepts names from `TOOL_NAMES`, and
`TOOL_REGISTRY` is typed so it must contain exactly those names. It runs in the save route
(`PUT /api/projects/[id]/tree`) and in the builder's `save_agent_tree` tool.

**Steps**
1. On any workflow page, open DevTools → Console and run (replace `<id>` with the project id from the URL):
   ```js
   fetch('/api/projects/<id>/tree', { method: 'PUT', headers: { 'Content-Type': 'application/json' },
     body: JSON.stringify({ version: 1, root: { id: 'a', type: 'agent', name: 'A', description: '',
       instructions: '', model: { provider: 'fireworks', name: '' }, tools: ['fly_to_moon'], children: [] } }) })
     .then(r => r.status + ' ' + r.statusText).then(console.log)
   ```
2. Repeat with `tools: ['web_search']`.

**Expected**: step 1 → `400` (the response body lists the allowed tool names); step 2 → `200`.

**Result**: _not run yet_

---

## T12.7 — Generated tree renders with no overlapping nodes

**Steps**
1. In the chat: *"Build a customer-support workflow with a manager and three workers: one searches my
   PDFs, one searches the web, one emails a summary."*
2. When the canvas redraws, look at the layout (use the Controls "fit view" button).

**Expected**: manager on top with its model to the right and tools in a row below; three workers side by side
underneath, each with its own tools below it; no node overlaps another. Reloading the page gives the
same layout.

**Result**: _not run yet_

---

## T12.8 — One prompt sends an email and creates a calendar event

**Steps**
1. In the chat: *"Build an assistant that can email people and put meetings in my calendar."*
2. Execution tab: *"Schedule a 30-minute call with `<second email>` tomorrow at 4pm called 'Conexus demo',
   and email them the agenda: intro, demo, questions."*

**Expected**: console shows both `create_event` and `send_email`; the event is in your Google Calendar
(with the guest invited) and the second inbox receives the agenda email.

**Result**: _not run yet_

---

## T12.9 — End to end, plus 5 agent types

For each row: new project → describe it in the chat → check the handoff (console: `transfer_to_agent_builder`
then `[llm] agentBuilder`), the live plan checklist, the tree saved + rendered → Execution tab → run it.

| # | Agent type | Chat request (build) | Execution prompt (run) | Result |
|---|---|---|---|---|
| 1 | ChatPDF | "Build an agent that answers questions from my uploaded PDFs." (upload a PDF first) | a question from the PDF | _not run yet_ |
| 2 | Sheet | "Build an agent that logs my daily expenses to sheet `<id>`, tab Sheet1." | "Log 50 for bus fare." | _not run yet_ |
| 3 | Image Reader | "Build an agent that describes images from a URL." | "What's in this picture? `<image URL>`" | _not run yet_ |
| 4 | Weather / Search | "Build me a weather agent." | "What's the weather in Pune right now?" | _not run yet_ |
| 5 | Email + Calendar | "Build an assistant that emails people and books meetings." | T12.8's prompt | _not run yet_ |

Also check once: plain "hello" in the chat is answered by the memory agent **without** a handoff.

**Result**: _not run yet_
