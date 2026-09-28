import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

// A ~2000-character piece of an ingested document. Only its small child chunks are embedded in Pinecone;
// search finds a child, then loads this parent (by `_id` = the child's `parentId`) for full context.
const parentChunkSchema = new Schema(
  {
    _id: { type: String, required: true }, // crypto.randomUUID()
    projectId: { type: String, required: true, index: true },
    text: { type: String, required: true },
    source: { type: String, required: true }, // e.g. file name, URL or "daily/2026-09-28"
    hash: { type: String, required: true }, // SHA-256 of `text`, so the same text is never embedded twice
  },
  { timestamps: true }
);

parentChunkSchema.index({ projectId: 1, hash: 1 });

export type ParentChunkDoc = InferSchemaType<typeof parentChunkSchema>;

const ParentChunk =
  (models.ParentChunk as Model<ParentChunkDoc>) || model<ParentChunkDoc>("ParentChunk", parentChunkSchema);

export default ParentChunk;
