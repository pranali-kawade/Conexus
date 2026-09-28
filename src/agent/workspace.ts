import path from "path";
import type { RunnableConfig } from "@langchain/core/runnables";

// Project ids are MongoDB ObjectIds (24 hex characters). Checking this also stops a crafted id like
// "../../etc" from pointing the workspace somewhere else.
const PROJECT_ID = /^[a-f0-9]{24}$/i;

// workspace/<projectId>/ — the only folder an agent may read or write.
export function getWorkspaceRoot(projectId: string): string {
  if (!PROJECT_ID.test(projectId)) {
    throw new Error(`Invalid project id: ${projectId}`);
  }
  return path.join(process.cwd(), "workspace", projectId);
}

// Turns a path the agent gave us into an absolute path inside the workspace.
// Anything that escapes it ("../x", "/etc/passwd") is rejected.
export function resolveSafe(projectId: string, relPath: string): string {
  const root = getWorkspaceRoot(projectId);
  const full = path.resolve(root, relPath);
  if (full !== root && !full.startsWith(root + path.sep)) {
    throw new Error(`Path "${relPath}" is outside the project workspace and was rejected`);
  }
  return full;
}

// Tools are shared by all projects; the project comes from the run config: { configurable: { projectId } }.
export function getProjectId(config: RunnableConfig): string {
  const projectId: unknown = config.configurable?.projectId;
  if (typeof projectId !== "string") {
    throw new Error("projectId is missing from the agent run config");
  }
  return projectId;
}
