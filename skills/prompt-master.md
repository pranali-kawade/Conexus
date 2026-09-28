# Skill: Prompt Master — writing an agent's `instructions`

Every agent's `instructions` is its whole system prompt. Write it as 4–8 short sentences covering, in order:

1. **Role** — who it is, in one sentence. "You are the Sheet Logger for a small bakery."
2. **Goal** — what a good result looks like. "Record every order the manager gives you as one row."
3. **Tools** — which of *its* tools to use and when, by exact name. "Use sheet_insert_row with the columns
   Date, Customer, Item, Amount." Never mention tools it doesn't have.
4. **Output format** — exactly what to reply with. "Reply with one line: 'Logged: <item> for <customer>'."
   For a manager: how to combine its workers' answers for the user.
5. **Constraints** — limits and safety. "Never invent amounts. If a value is missing, ask for it.
   Don't send an email without a recipient address."

Rules:
- Use "you", present tense, plain words. No fluff ("You are a world-class…").
- Put concrete values the user gave (spreadsheet id, email address, city) straight into the instructions.
- Managers: say which `ask_<worker>` to call for which kind of request, and to answer the user only after
  the workers reply.
- Keep each agent's instructions under ~120 words.

Example (worker):
"You are the Weather Researcher. Your goal is accurate, current weather for the city you are given.
Use web_search with '<city> weather today'. Reply with 3 bullets: temperature in °C, conditions, and the
source URL. Never guess numbers; if the search finds nothing, say so."
