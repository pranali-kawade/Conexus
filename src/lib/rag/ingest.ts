import { createHash, randomUUID } from "crypto";
import { Document } from "@langchain/core/documents";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { connectDB } from "@/lib/db";
import { getVectorStore } from "@/lib/vector/pinecone";
import ParentChunk from "@/models/ParentChunk";

const parentSplitter = new RecursiveCharacterTextSplitter({ chunkSize: 2000, chunkOverlap: 200 });
const childSplitter = new RecursiveCharacterTextSplitter({ chunkSize: 400, chunkOverlap: 50 });

function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

// Parent-document ingestion:
//   1. split each document into parents (~2000 chars)
//   2. skip parents whose SHA-256 hash is already stored for this project (no re-embedding)
//   3. split the new parents into children (~400 chars) that remember their parent's id
//   4. embed only the children, batched, into Pinecone (namespace = projectId)
//   5. save the parents in MongoDB
// Every document needs `metadata.source`. Returns how many child chunks were embedded.
export async function ingestDocuments(projectId: string, docs: Document[]): Promise<number> {
  await connectDB();

  const parents: { _id: string; projectId: string; text: string; source: string; hash: string }[] = [];
  for (const doc of docs) {
    const source = String(doc.metadata.source ?? "unknown");
    for (const text of await parentSplitter.splitText(doc.pageContent)) {
      parents.push({ _id: randomUUID(), projectId, text, source, hash: sha256(text) });
    }
  }

  // One query for all hashes: which of these texts do we already have?
  const existing = await ParentChunk.find(
    { projectId, hash: { $in: parents.map((p) => p.hash) } },
    { hash: 1 }
  ).lean();
  const known = new Set(existing.map((p) => p.hash));
  const seen = new Set<string>();
  const newParents = parents.filter((p) => {
    if (known.has(p.hash) || seen.has(p.hash)) return false;
    seen.add(p.hash);
    return true;
  });
  if (newParents.length === 0) return 0;

  // Children carry only { parentId, source } as metadata (Pinecone metadata must stay small and flat).
  const children: Document[] = [];
  for (const parent of newParents) {
    for (const text of await childSplitter.splitText(parent.text)) {
      children.push(new Document({ pageContent: text, metadata: { parentId: parent._id, source: parent.source } }));
    }
  }

  try {
    await getVectorStore(projectId).addDocuments(children);
  } catch (error) {
    throw new Error(`Embedding or Pinecone upsert failed: ${(error as Error).message}`);
  }
  console.log(`[embed] cohere model=${process.env.COHERE_EMBED_MODEL} chunks=${children.length} (pinecone upsert)`);

  await ParentChunk.insertMany(newParents);
  return children.length;
}
