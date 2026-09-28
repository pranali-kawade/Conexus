import { promises as fs } from "fs";
import path from "path";
import { getWorkspaceRoot } from "@/agent/workspace";

export type ChatRole = "user" | "assistant";
export type ChatMessage = { role: ChatRole; content: string };

const HEADER = /^## \[\d{2}:\d{2}\] (user|assistant)$/;

const pad = (n: number) => String(n).padStart(2, "0");

// "2026-09-28" in the server's local time zone.
export function toDateStamp(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function getDailyDir(projectId: string): string {
  return path.join(getWorkspaceRoot(projectId), "memory", "daily");
}

// Appends one message to workspace/<projectId>/memory/daily/YYYY-MM-DD.md as:
// ## [HH:MM] user
// <content>
export async function appendMessage(projectId: string, role: ChatRole, content: string): Promise<void> {
  const now = new Date();
  const dir = getDailyDir(projectId);
  const file = path.join(dir, `${toDateStamp(now)}.md`);
  const entry = `## [${pad(now.getHours())}:${pad(now.getMinutes())}] ${role}\n${content}\n`;

  try {
    await fs.mkdir(dir, { recursive: true });
    await fs.appendFile(file, entry, "utf8");
  } catch (error) {
    throw new Error(`Could not write chat history for project ${projectId}: ${(error as Error).message}`);
  }
}

// Turns one daily .md file back into messages: each "## [HH:MM] role" line starts a new message.
export function parseDailyLog(text: string): ChatMessage[] {
  const messages: ChatMessage[] = [];
  for (const line of text.split("\n")) {
    const header = HEADER.exec(line);
    if (header) {
      messages.push({ role: header[1] as ChatRole, content: "" });
    } else if (messages.length > 0) {
      const last = messages[messages.length - 1];
      last.content = last.content ? `${last.content}\n${line}` : line;
    }
  }
  return messages.map((m) => ({ ...m, content: m.content.trim() }));
}

// All daily logs of a project, oldest day first. File names are YYYY-MM-DD.md, so sorting by name sorts by date.
export async function readHistory(projectId: string): Promise<ChatMessage[]> {
  const dir = getDailyDir(projectId);
  let files: string[];
  try {
    files = (await fs.readdir(dir)).filter((f) => f.endsWith(".md")).sort();
  } catch {
    return []; // No folder yet: this project has no chat history.
  }

  const messages: ChatMessage[] = [];
  for (const file of files) {
    const text = await fs.readFile(path.join(dir, file), "utf8");
    messages.push(...parseDailyLog(text));
  }
  return messages;
}
