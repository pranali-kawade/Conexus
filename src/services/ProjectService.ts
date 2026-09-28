import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import Project from "@/models/Project";

// The shape we send to the frontend: plain JSON, `_id` renamed to `id`, dates as ISO strings.
export type ProjectDTO = {
  id: string;
  name: string;
  updatedAt: string;
};

type ProjectRecord = { _id: unknown; name: string; updatedAt: Date };

function toDTO(doc: ProjectRecord): ProjectDTO {
  return {
    id: String(doc._id),
    name: doc.name,
    updatedAt: doc.updatedAt.toISOString(),
  };
}

// Singleton: one shared instance for the whole server (private constructor + getInstance).
export class ProjectService {
  private static instance: ProjectService | null = null;

  private constructor() {}

  static getInstance(): ProjectService {
    if (!ProjectService.instance) {
      ProjectService.instance = new ProjectService();
    }
    return ProjectService.instance;
  }

  async createProject(userId: string): Promise<ProjectDTO> {
    await connectDB();
    const project = await Project.create({ userId });
    return toDTO(project);
  }

  async getProjects(userId: string, skip: number, limit: number): Promise<ProjectDTO[]> {
    await connectDB();
    const projects = await Project.find({ userId }).sort({ updatedAt: -1 }).skip(skip).limit(limit).lean();
    return projects.map(toDTO);
  }

  // Returns null when the id is malformed or the project belongs to someone else.
  async getProject(id: string, userId: string): Promise<ProjectDTO | null> {
    if (!isValidObjectId(id)) return null;
    await connectDB();
    const project = await Project.findOne({ _id: id, userId }).lean();
    return project ? toDTO(project) : null;
  }

  async updateProject(id: string, userId: string, { name }: { name: string }): Promise<ProjectDTO | null> {
    if (!isValidObjectId(id)) return null;
    await connectDB();
    const project = await Project.findOneAndUpdate({ _id: id, userId }, { name }, { returnDocument: "after" }).lean();
    return project ? toDTO(project) : null;
  }
}
