import { Document } from "@langchain/core/documents";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { getSmallModel, MAX_TOKENS } from "@/lib/llm/factory";
import { stripThinking } from "@/lib/sanitize";

// With this many documents or fewer, compression isn't worth an LLM call.
const MIN_DOCS_TO_COMPRESS = 3;

const INSTRUCTIONS = `You extract relevant text. For each numbered document, copy ONLY the sentences that help
answer the question, word for word. Write each document's result under a line "### <number>".
If a document has nothing relevant, write "### <number>" followed by an empty line. Add nothing else.`;

// Contextual compression: one small-model call for all documents together that keeps only the sentences
// relevant to `query`. Documents that come back empty are dropped.
export async function compress(query: string, docs: Document[]): Promise<Document[]> {
  if (docs.length <= MIN_DOCS_TO_COMPRESS) return docs;

  const numbered = docs.map((doc, i) => `### ${i + 1}\n${doc.pageContent}`).join("\n\n");

  let text: string;
  try {
    const response = await getSmallModel(MAX_TOKENS.summary).invoke([
      new SystemMessage(INSTRUCTIONS),
      new HumanMessage(`Question: ${query}\n\n${numbered}`),
    ]);
    console.log(
      `[llm] compress model=${process.env.LLM_SMALL_MODEL} docs=${docs.length} tokens=${response.usage_metadata?.total_tokens ?? "n/a"}`
    );
    text = stripThinking(response.text);
  } catch (error) {
    // Better to answer with uncompressed context than to fail the whole search.
    console.error("[llm] compress failed, using uncompressed documents:", error);
    return docs;
  }

  // The model ignored the format: keep the originals rather than silently losing all context.
  if (!/^### \d+/m.test(text)) return docs;

  // Split the answer back into per-document pieces: "### 2\n...sentences..."
  const compressed: Document[] = [];
  for (const block of text.split(/^### /m)) {
    const match = /^(\d+)\s*\n?([\s\S]*)$/.exec(block.trim());
    if (!match) continue;
    const original = docs[Number(match[1]) - 1];
    const kept = match[2].trim();
    if (original && kept) {
      compressed.push(new Document({ pageContent: kept, metadata: original.metadata }));
    }
  }
  return compressed;
}
