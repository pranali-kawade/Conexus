import { promises as fs } from "fs";
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { getProjectId, resolveSafe } from "@/agent/workspace";
import { agentTreeSchema } from "@/lib/agentTree/schema";
import { emitToProject } from "@/lib/socket";
import { ProjectService } from "@/services/ProjectService";

// Builder tool: validates the AgentTree JSON the builder wrote to a workspace file and saves it as the
// project's workflow. Errors come back as text so the builder can fix the file and call it again.
export const saveAgentTreeTool = tool(
  async ({ filename }, config) => {
    try {
      const projectId = getProjectId(config);
      const userId: unknown = config.configurable?.userId;
      if (typeof userId !== "string") return "Error: userId is missing from the run config.";

      const text = await fs.readFile(resolveSafe(projectId, filename), "utf8");
      let json: unknown;
      try {
        json = JSON.parse(text);
      } catch (error) {
        return `Error: ${filename} is not valid JSON: ${(error as Error).message}. Fix the file and try again.`;
      }

      const parsed = agentTreeSchema.safeParse(json);
      if (!parsed.success) {
        return `Error: the tree does not match the AgentTree schema:\n${z.prettifyError(parsed.error)}\nFix ${filename} and call save_agent_tree again.`;
      }

      const saved = await ProjectService.getInstance().updateTree(projectId, userId, parsed.data);
      if (!saved) return "Error: project not found.";

      emitToProject(projectId, "tree-updated", {}); // the open canvas reloads the tree
      return `Saved the workflow "${parsed.data.root.name}" to the project. The canvas has been updated.`;
    } catch (error) {
      return `Error: could not save the tree: ${(error as Error).message}`;
    }
  },
  {
    name: "save_agent_tree",
    description:
      "Save an AgentTree as the project's workflow. First write the tree as JSON to a file in the workspace " +
      "(e.g. agent-tree.json) with write_file, then call this with that file name.",
    schema: z.object({ filename: z.string().describe("Workspace file containing the AgentTree JSON") }),
  }
);
