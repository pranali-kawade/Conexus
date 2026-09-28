import { MemoryManager } from "@/agent/memory/MemoryManager";

const BASE_INSTRUCTIONS = `You are Conexus, an assistant that helps users design and run teams of AI agents.
Answer clearly and briefly. Use Markdown for lists and tables.
Use the memory sections below to remember what the user told you before. If they don't contain the
answer, say so instead of guessing.`;

type AssembleInput = { projectId: string; userMessage: string };

// Builds the system prompt in a fixed order:
//   1. System layer   – base agent instructions
//   2. Profile layer  – Memory.md (long-lived summary)
//   3. Relevant memory – today's log (RAG results are added in Week 6)
export async function assemble(input: AssembleInput): Promise<string> {
  const memory = new MemoryManager(input.projectId);
  const [profile, todayLog] = await Promise.all([memory.getMemoryFile(), memory.getTodayLog()]);

  const sections = [
    BASE_INSTRUCTIONS,
    `## Long-term memory (Memory.md)\n${profile.trim() || "(empty)"}`,
    `## Today's conversation so far\n${todayLog.trim() || "(nothing yet)"}`,
  ];
  return sections.join("\n\n");
}
