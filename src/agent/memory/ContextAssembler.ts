import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { MemoryManager } from "@/agent/memory/MemoryManager";
import { estimateTokens } from "@/agent/utils/tokens";
import { getSmallModel, MAX_TOKENS } from "@/lib/llm/factory";
import { stripThinking } from "@/lib/sanitize";

const BASE_INSTRUCTIONS = `You are Conexus, an assistant that helps users design and run teams of AI agents.
Answer clearly and briefly. Use Markdown for lists and tables.
Use the memory sections below to remember what the user told you before. If they don't contain the
answer, say so instead of guessing.`;

// Above this size the older part of today's log is summarized into Memory.md (Book of Work: 8k).
const CONTEXT_TOKEN_LIMIT = 8000;
// How many of the newest log entries stay word-for-word after summarizing.
const KEEP_RECENT_ENTRIES = 6;

type AssembleInput = { projectId: string; userMessage: string };

function buildPrompt(profile: string, todayLog: string): string {
  return [
    BASE_INSTRUCTIONS,
    `## Long-term memory (Memory.md)\n${profile.trim() || "(empty)"}`,
    `## Today's conversation so far\n${todayLog.trim() || "(nothing yet)"}`,
  ].join("\n\n");
}

// Splits a daily log into entries; each starts with a "## [HH:MM] role" line.
function splitEntries(log: string): string[] {
  return log.split(/(?=^## \[\d{2}:\d{2}\] (?:user|assistant)$)/m).filter((entry) => entry.trim());
}

// Summarizes all but the newest entries of today's log with the small model, appends the summary to
// Memory.md, and keeps only the recent entries in today's file. One LLM call.
async function compactTodayLog(memory: MemoryManager, todayLog: string): Promise<void> {
  const entries = splitEntries(todayLog);
  if (entries.length <= KEEP_RECENT_ENTRIES) return; // Nothing old enough to summarize.

  const older = entries.slice(0, -KEEP_RECENT_ENTRIES).join("");
  const recent = entries.slice(-KEEP_RECENT_ENTRIES).join("");

  const model = getSmallModel(MAX_TOKENS.summary);
  const response = await model.invoke([
    new SystemMessage(
      "Summarize this conversation log as short Markdown bullet points. Keep facts about the user, their " +
        "goals, decisions made and open tasks. Leave out greetings and small talk."
    ),
    new HumanMessage(older),
  ]);
  console.log(
    `[llm] summarize-log model=${process.env.LLM_SMALL_MODEL} tokens=${response.usage_metadata?.total_tokens ?? "n/a"}`
  );

  const stamp = new Date().toISOString().slice(0, 16).replace("T", " ");
  await memory.appendToMemoryFile(`### Summary (${stamp})\n${stripThinking(response.text)}`);
  await memory.replaceTodayLog(recent);
}

// Builds the system prompt in a fixed order:
//   1. System layer    – base agent instructions
//   2. Profile layer   – Memory.md (long-lived summary)
//   3. Relevant memory – today's log (RAG results are added in Week 6)
// If the result is over 8k tokens, the older part of today's log is summarized first (at most once).
export async function assemble(input: AssembleInput): Promise<string> {
  const memory = new MemoryManager(input.projectId);
  const [profile, todayLog] = await Promise.all([memory.getMemoryFile(), memory.getTodayLog()]);

  const prompt = buildPrompt(profile, todayLog);
  if (estimateTokens(prompt) <= CONTEXT_TOKEN_LIMIT) return prompt;

  await compactTodayLog(memory, todayLog);
  const [newProfile, newTodayLog] = await Promise.all([memory.getMemoryFile(), memory.getTodayLog()]);
  return buildPrompt(newProfile, newTodayLog);
}
