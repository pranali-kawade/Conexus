import type { StructuredTool } from "@langchain/core/tools";
import { appendFileTool, globFilesTool, grepFilesTool, readFileTool, writeFileTool } from "@/agent/tools/fs";
import {
  createEventTool,
  sendEmailTool,
  sheetCreateTool,
  sheetInsertRowTool,
  sheetReadRowsTool,
} from "@/agent/tools/google";
import { chatPdfTool, searchMemoryTool } from "@/agent/tools/rag";
import { readImageTool } from "@/agent/tools/readImage";
import type { ToolName } from "@/agent/tools/toolNames";
import { webSearchTool } from "@/agent/tools/webSearch";

// Every tool a generated AgentTree may use, by name. The workflow executor looks tools up here; the
// right panel's list and the AgentTree schema use the same names (TOOL_NAMES).
export const TOOL_REGISTRY: Record<ToolName, StructuredTool> = {
  search_memory: searchMemoryTool,
  chat_pdf: chatPdfTool,
  read_image: readImageTool,
  web_search: webSearchTool,
  send_email: sendEmailTool,
  create_event: createEventTool,
  sheet_create: sheetCreateTool,
  sheet_insert_row: sheetInsertRowTool,
  sheet_read_rows: sheetReadRowsTool,
  write_file: writeFileTool,
  read_file: readFileTool,
  append_file: appendFileTool,
  glob_files: globFilesTool,
  grep_files: grepFilesTool,
};
