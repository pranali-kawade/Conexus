import { isValidObjectId } from "mongoose";
import type { AgentTree } from "@/lib/agentTree/schema";
import type { ChatMessage } from "@/lib/chatHistory";
import { connectDB } from "@/lib/db";
import Project from "@/models/Project";

// The shape we send to the frontend: plain JSON, `_id` renamed to `id`, dates as ISO strings.
export type ProjectDTO = {
  id: string;
  name: string;
  updatedAt: string;
  agentTree: unknown; // saved AgentTree JSON, or null
};

type ProjectRecord = { _id: unknown; name: string; updatedAt: Date; agentTree?: unknown };

function toDTO(doc: ProjectRecord): ProjectDTO {
  return {
    id: String(doc._id),
    name: doc.name,
    updatedAt: doc.updatedAt.toISOString(),
    agentTree: doc.agentTree ?? null,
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
    const projects = await Project.find({ userId })
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();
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

  // Deletes the user's project. Returns false when there was no such project for this user.
  async deleteProject(id: string, userId: string): Promise<boolean> {
    if (!isValidObjectId(id)) return false;
    await connectDB();
    const deleted = await Project.findOneAndDelete({ _id: id, userId }).lean();
    return deleted !== null;
  }

  async getExecutionHistory(id: string, userId: string, limit?: number): Promise<ChatMessage[] | null> {
    if (!isValidObjectId(id)) return null;
    await connectDB();
    const query = Project.findOne({ _id: id, userId }).select("+executionHistory");
    if (limit) query.slice("executionHistory", -limit);
    const project = await query.lean();
    return project ? (project.executionHistory ?? []).map(({ role, content }) => ({ role: role as ChatMessage["role"], content })) : null;
  }

  async appendExecutionTurn(id: string, userId: string, turn: ChatMessage[]): Promise<void> {
    const result = await Project.updateOne({ _id: id, userId }, { $push: { executionHistory: { $each: turn } } }, { timestamps: false });
    if (!result.matchedCount) throw new Error("Could not save execution history: project no longer exists.");
  }

  // Saves an AgentTree that the caller has already validated with the Zod schema.
  async updateTree(id: string, userId: string, agentTree: AgentTree, suggestedName?: string): Promise<ProjectDTO | null> {
    if (!isValidObjectId(id)) return null;
    await connectDB();
    const filter = { _id: id, userId };
    if (suggestedName) {
      const named = await Project.findOneAndUpdate(
        { ...filter, name: "Untitled Project", agentTree: null },
        { agentTree, name: suggestedName },
        { returnDocument: "after" }
      ).lean();
      if (named) return toDTO(named);
    }
    const project = await Project.findOneAndUpdate(filter, { agentTree }, { returnDocument: "after" }).lean();
    return project ? toDTO(project) : null;
  }
}
