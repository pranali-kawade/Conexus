import { promises as fs } from "fs";
import path from "path";
import { getWorkspaceRoot } from "@/agent/workspace";
import { appendMessage, getDailyDir, toDateStamp, type ChatRole } from "@/lib/chatHistory";

// Reads a file, or returns "" if it doesn't exist yet.
async function readOrEmpty(file: string): Promise<string> {
  try {
    return await fs.readFile(file, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return "";
    throw new Error(`Could not read ${file}: ${(error as Error).message}`);
  }
}

// Memory of one project, stored as Markdown files:
//   memory/daily/YYYY-MM-DD.md  – today's (and recent days') conversation log
//   memory/Memory.md            – long-lived summary of what the agent should remember
//   memory/archive/             – daily logs that have been archived
export class MemoryManager {
  private readonly memoryDir: string;

  constructor(private readonly projectId: string) {
    this.memoryDir = path.join(getWorkspaceRoot(projectId), "memory");
  }

  private dailyFile(date: string): string {
    return path.join(getDailyDir(this.projectId), `${date}.md`);
  }

  get memoryFilePath(): string {
    return path.join(this.memoryDir, "Memory.md");
  }

  async getTodayLog(): Promise<string> {
    return readOrEmpty(this.dailyFile(toDateStamp(new Date())));
  }

  async appendInteraction(role: ChatRole, content: string): Promise<void> {
    await appendMessage(this.projectId, role, content);
  }

  async getMemoryFile(): Promise<string> {
    return readOrEmpty(this.memoryFilePath);
  }

  async appendToMemoryFile(text: string): Promise<void> {
    try {
      await fs.mkdir(this.memoryDir, { recursive: true });
      await fs.appendFile(this.memoryFilePath, `${text.trim()}\n\n`, "utf8");
    } catch (error) {
      throw new Error(`Could not update Memory.md: ${(error as Error).message}`);
    }
  }

  // Replaces today's log (used after the older part has been summarized into Memory.md).
  async replaceTodayLog(text: string): Promise<void> {
    try {
      await fs.writeFile(this.dailyFile(toDateStamp(new Date())), text, "utf8");
    } catch (error) {
      throw new Error(`Could not rewrite today's log: ${(error as Error).message}`);
    }
  }

  // Moves memory/daily/<date>.md into memory/archive/. `date` is "YYYY-MM-DD".
  async archiveDay(date: string): Promise<void> {
    const archiveDir = path.join(this.memoryDir, "archive");
    try {
      await fs.mkdir(archiveDir, { recursive: true });
      await fs.rename(this.dailyFile(date), path.join(archiveDir, `${date}.md`));
    } catch (error) {
      throw new Error(`Could not archive day ${date}: ${(error as Error).message}`);
    }
  }
}
