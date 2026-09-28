import { promises as fs } from "fs";
import path from "path";

export type ChatRole = "user" | "assistant";

const pad = (n: number) => String(n).padStart(2, "0");

// "2026-09-28" in the server's local time zone.
export function toDateStamp(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function getDailyDir(projectId: string): string {
  return path.join(process.cwd(), "workspace", projectId, "memory", "daily");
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
