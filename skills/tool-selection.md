# Skill: Choosing tools

Pick the fewest tools that do the job. Every tool listed costs tokens on every call.

| Need | Tool |
|---|---|
| Answer from PDFs the user uploaded | `chat_pdf` |
| Recall past conversations, uploaded files or saved web pages | `search_memory` |
| Current facts, news, prices, weather | `web_search` |
| Describe or read text from an image at a URL | `read_image` |
| Send an email from the user's Gmail | `send_email` |
| Put a meeting or reminder in the user's calendar | `create_event` |
| Create a spreadsheet with headers and initial rows, then return its link | `sheet_create` (pass all rows in one call, which already requests user approval) |
| Add a row to / read rows from a Google Sheet | `sheet_insert_row`, `sheet_read_rows` |
| Keep notes or drafts in the project workspace | `write_file`, `read_file`, `append_file`, `glob_files`, `grep_files` |

Notes:
- Give a Sheets agent the create, read, and append tools so it can handle follow-up requests.
  Read and append use the spreadsheet ID from the link. Reuse the destination from the execution conversation
  when available. Creation takes a title and initial rows and returns a new link.
- `create_event` needs ISO 8601 times with a timezone; the agent knows the current date and time.
- For "email **and** calendar" requests, one agent with both tools is simpler than two agents.
