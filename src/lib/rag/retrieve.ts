import { Document } from "@langchain/core/documents";
import { connectDB } from "@/lib/db";
import { bm25Search } from "@/lib/rag/bm25";
import { compress } from "@/lib/rag/compress";
import { getVectorStore } from "@/lib/vector/pinecone";
import ParentChunk from "@/models/ParentChunk";

// Hybrid retrieval pipeline:
//   1. vector search for child chunks (Pinecone, 1 Cohere embedQuery call)
//   2. map children to their parentIds
//   3. dedupe the parentIds (several children often share one parent)
//   4. merge with BM25 keyword results over the parents (dedupe again)
//   5. compress (one small-model call, only when more than 3 docs)
//   6. return the top k
// With onlyPdfs, only chunks from uploaded PDFs (source ends in ".pdf") are considered (used by chat_pdf).
export async function hybridRetrieve(projectId: string, query: string, k = 5, onlyPdfs = false): Promise<Document[]> {
  await connectDB();
  const isWanted = (source: unknown) => !onlyPdfs || String(source).toLowerCase().endsWith(".pdf");

  // 1–3. Ask for extra children, since several usually point at the same parent (and more when some
  // results will be filtered out).
  let children: Document[] = [];
  try {
    children = (await getVectorStore(projectId).similaritySearch(query, onlyPdfs ? k * 4 : k * 2)).filter((c) =>
      isWanted(c.metadata.source)
    );
  } catch (error) {
    // Keyword search can still answer, so a vector-store problem shouldn't fail the whole search.
    console.error("[rag] vector search failed, using BM25 only:", error);
  }
  console.log(`[embed] cohere query model=${process.env.COHERE_EMBED_MODEL} (pinecone search, ${children.length} hits)`);
  const vectorParentIds = [...new Set(children.map((c) => String(c.metadata.parentId)))];

  const parents = await ParentChunk.find({ projectId, _id: { $in: vectorParentIds } }, { text: 1, source: 1 }).lean();
  const byId = new Map(parents.map((p) => [String(p._id), p]));
  // Keep the vector-search ranking order.
  const vectorDocs: Document[] = [];
  for (const id of vectorParentIds) {
    const p = byId.get(id);
    if (p) vectorDocs.push(new Document({ pageContent: p.text, metadata: { parentId: id, source: p.source } }));
  }

  // 4. Merge with BM25, skipping parents we already have.
  const keywordDocs = await bm25Search(projectId, query, k, onlyPdfs);
  const merged: Document[] = [...vectorDocs];
  const seen = new Set(vectorDocs.map((d) => d.metadata.parentId));
  for (const doc of keywordDocs) {
    if (!seen.has(doc.metadata.parentId)) {
      seen.add(doc.metadata.parentId);
      merged.push(doc);
    }
  }

  // 5–6. Compress at most 2k candidates (keeps the compression prompt small), then return the top k.
  const compressed = await compress(query, merged.slice(0, k * 2));
  return compressed.slice(0, k);
}

// Formats retrieved documents for an agent: "[source]\ntext", separated by blank lines.
export function formatDocs(docs: Document[]): string {
  if (docs.length === 0) return "Nothing relevant was found.";
  return docs.map((d) => `[${d.metadata.source}]\n${d.pageContent}`).join("\n\n---\n\n");
}
