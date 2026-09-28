import { promises as fs } from "fs";
import path from "path";
import { Document } from "@langchain/core/documents";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { estimateTokens } from "@/agent/utils/tokens";
import { getWorkspaceRoot } from "@/agent/workspace";
import { appendMessage, getDailyDir, toDateStamp, type ChatRole } from "@/lib/chatHistory";
import { getSmallModel, MAX_TOKENS } from "@/lib/llm/factory";
import { ingestDocuments } from "@/lib/rag/ingest";
import { stripThinking } from "@/lib/sanitize";

const MIN_TOKENS_TO_ARCHIVE = 500;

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

  // Archives one day (`date` is "YYYY-MM-DD"):
  //   1. skip it if the log is under 500 tokens (not worth an LLM call and an embedding)
  //   2. summarize the day's .md with the small model
  //   3. ingest the summary into Pinecone (source "daily/YYYY-MM-DD") so search_memory can find it
  //   4. move the raw file to memory/archive/
  // Returns false when the day was skipped.
  async archiveDay(date: string): Promise<boolean> {
    const log = await readOrEmpty(this.dailyFile(date));
    if (estimateTokens(log) < MIN_TOKENS_TO_ARCHIVE) return false;

    const response = await getSmallModel(MAX_TOKENS.summary).invoke([
      new SystemMessage(
        "Summarize this day's conversation as Markdown bullet points: what the user wanted, facts about them, " +
          "decisions, agents or workflows built, and open tasks. Leave out greetings and small talk."
      ),
      new HumanMessage(log),
    ]);
    console.log(
      `[llm] archive-day ${date} model=${process.env.LLM_SMALL_MODEL} tokens=${response.usage_metadata?.total_tokens ?? "n/a"}`
    );

    const summary = `Summary of ${date}\n\n${stripThinking(response.text)}`;
    await ingestDocuments(this.projectId, [new Document({ pageContent: summary, metadata: { source: `daily/${date}` } })]);

    const archiveDir = path.join(this.memoryDir, "archive");
    try {
      await fs.mkdir(archiveDir, { recursive: true });
      await fs.rename(this.dailyFile(date), path.join(archiveDir, `${date}.md`));
    } catch (error) {
      throw new Error(`Could not archive day ${date}: ${(error as Error).message}`);
    }
    return true;
  }

  // Archives every daily log older than today. Called when the user sends a message, so it only
  // does work (at most once per past day) as a result of a user action.
  async archivePastDays(): Promise<void> {
    const today = toDateStamp(new Date());
    let files: string[];
    try {
      files = await fs.readdir(getDailyDir(this.projectId));
    } catch {
      return; // No daily folder yet.
    }
    const pastDays = files
      .filter((f) => /^\d{4}-\d{2}-\d{2}\.md$/.test(f))
      .map((f) => f.slice(0, 10))
      .filter((date) => date < today)
      .sort();
    for (const date of pastDays) {
      await this.archiveDay(date);
    }
  }
}
