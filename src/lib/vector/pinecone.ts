import { CohereEmbeddings } from "@langchain/cohere";
import { PineconeStore } from "@langchain/pinecone";
import { Pinecone } from "@pinecone-database/pinecone";

// Cohere allows up to 96 texts per embed request, so one ingest is usually a single call.
const COHERE_MAX_BATCH = 96;

let pinecone: Pinecone | null = null;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set in .env.local`);
  return value;
}

// embed-english-v3.0 → 1024-dimension vectors, matching our Pinecone index. The model is always passed
// explicitly: a different model would produce vectors that don't fit the index.
// LangChain's CohereEmbeddings sends input_type "search_document" in embedDocuments (ingest) and
// "search_query" in embedQuery (search). The API key is read from COHERE_API_KEY.
export function getEmbeddings(): CohereEmbeddings {
  return new CohereEmbeddings({
    model: requireEnv("COHERE_EMBED_MODEL"),
    batchSize: COHERE_MAX_BATCH,
    maxRetries: 1,
  });
}

// One Pinecone index for the whole app, one namespace per project (namespace = projectId), so a search
// only ever sees that project's vectors. The index already exists (dimension 1024, cosine); we never create it.
export function getVectorStore(projectId: string): PineconeStore {
  if (!pinecone) pinecone = new Pinecone({ apiKey: requireEnv("PINECONE_API_KEY") });
  return new PineconeStore(getEmbeddings(), {
    pineconeIndex: pinecone.index(requireEnv("PINECONE_INDEX_NAME")),
    namespace: projectId,
    maxRetries: 1,
  });
}
