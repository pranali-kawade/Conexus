// Names of every tool in TOOL_REGISTRY (src/agent/tools/registry.ts).
// Kept in this tiny file because the registry imports server-only code (googleapis, fs, the database),
// while the canvas and the AgentTree schema run in the browser. The registry is typed
// `Record<ToolName, ...>`, so TypeScript fails if this list and the registry ever differ.
export const TOOL_NAMES = [
  "search_memory",
  "chat_pdf",
  "read_image",
  "web_search",
  "send_email",
  "create_event",
  "sheet_create",
  "sheet_insert_row",
  "sheet_read_rows",
  "write_file",
  "read_file",
  "append_file",
  "glob_files",
  "grep_files",
] as const;

export type ToolName = (typeof TOOL_NAMES)[number];

export function isToolName(name: string): name is ToolName {
  return (TOOL_NAMES as readonly string[]).includes(name);
}
