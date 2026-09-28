import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const projectSchema = new Schema(
  {
    name: { type: String, required: true, default: "Untitled Project" },
    userId: { type: String, required: true, index: true },
  },
  { timestamps: true }
);

export type ProjectDoc = InferSchemaType<typeof projectSchema>;

// In dev, hot reloads re-run this file; reuse the model if Mongoose already has it.
const Project = (models.Project as Model<ProjectDoc>) || model<ProjectDoc>("Project", projectSchema);

export default Project;
