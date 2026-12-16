# Skill: AgentTree format

How to design the tree (the JSON rules are above; this is about structure).

- **One manager, few workers.** The root (`"type": "agent"`) talks to the user and delegates. Add a
  sub-agent (`"type": "subagent"`) only for a clearly separate job (e.g. "research", "write the email",
  "log to the sheet"). 1–4 sub-agents is normal; a single agent is fine for simple requests.
- **Give tools to the agent that uses them.** A sub-agent that searches the web gets `web_search`; the
  manager doesn't need it too.
- **Ids** are short, lowercase, hyphenated and unique: `invoice-manager`, `sheet-logger`.
- **Names** are 1–3 words ("Sheet Logger"); **descriptions** are one sentence saying what it does.
  The manager sees each child as a tool called `ask_<child name>` with that description, so make the
  description say *when* to use the child.
- **Models:** use the configured provider shown in the builder instructions, with an empty model name to use its default.
- Nesting deeper than 2 levels is never reached at run time. Keep it flat.
