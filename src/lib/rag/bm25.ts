import { BM25Retriever } from "@langchain/community/retrievers/bm25";
import { Document } from "@langchain/core/documents";
import { connectDB } from "@/lib/db";
import ParentChunk from "@/models/ParentChunk";

// Keyword search (BM25) over this project's parent chunks, loaded from MongoDB at query time.
// BM25 ranks by exact word matches, which catches names, codes and numbers that vector search can miss.
// Runs locally: no API call. With onlyPdfs, only chunks from uploaded PDFs are searched.
export async function bm25Search(projectId: string, query: string, k: number, onlyPdfs = false): Promise<Document[]> {
  await connectDB();
  const filter = onlyPdfs ? { projectId, source: /\.pdf$/i } : { projectId };
  const parents = await ParentChunk.find(filter, { text: 1, source: 1 }).lean();
  if (parents.length === 0) return [];

  const docs = parents.map(
    (p) => new Document({ pageContent: p.text, metadata: { parentId: String(p._id), source: p.source } })
  );
  const retriever = BM25Retriever.fromDocuments(docs, { k });
  return retriever.invoke(query);
}
