import { BM25Retriever } from "@langchain/community/retrievers/bm25";
import { Document } from "@langchain/core/documents";
import { connectDB } from "@/lib/db";
import ParentChunk from "@/models/ParentChunk";

// Keyword search (BM25) over this project's parent chunks, loaded from MongoDB at query time.
// BM25 ranks by exact word matches, which catches names, codes and numbers that vector search can miss.
// Runs locally: no API call.
export async function bm25Search(projectId: string, query: string, k: number): Promise<Document[]> {
  await connectDB();
  const parents = await ParentChunk.find({ projectId }, { text: 1, source: 1 }).lean();
  if (parents.length === 0) return [];

  const docs = parents.map(
    (p) => new Document({ pageContent: p.text, metadata: { parentId: String(p._id), source: p.source } })
  );
  const retriever = BM25Retriever.fromDocuments(docs, { k });
  return retriever.invoke(query);
}
