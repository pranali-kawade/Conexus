import { promises as fs } from "fs";
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { getProjectId, resolveSafe } from "@/agent/workspace";
import type { ToolName } from "@/agent/tools/toolNames";
import type { AgentNode } from "@/lib/agentTree/schema";
import { parseAgentTreeText } from "@/lib/agentTree/parse";
import { emitToProject } from "@/lib/socket";
import { ProjectService } from "@/services/ProjectService";

const SHEETS_TOOLS: ToolName[] = ["sheet_create", "sheet_read_rows", "sheet_insert_row"];

// A Sheets agent often needs to read or append to a spreadsheet it created in an earlier run.
function addSheetsTools(node: AgentNode): void {
  if (node.tools.some((name) => SHEETS_TOOLS.includes(name))) {
    node.tools = [...new Set([...node.tools, ...SHEETS_TOOLS])];
  }
  node.children.forEach(addSheetsTools);
}

// Builder tool: validates the AgentTree JSON the builder wrote to a workspace file and saves it as the
// project's workflow. Errors come back as text so the builder can fix the file and call it again.
export const saveAgentTreeTool = tool(
  async ({ filename }, config) => {
    try {
      const projectId = getProjectId(config);
      const userId: unknown = config.configurable?.userId;
      if (typeof userId !== "string") return "Error: userId is missing from the run config.";

      const text = await fs.readFile(resolveSafe(projectId, filename), "utf8");
      const result = parseAgentTreeText(text);
      if ("error" in result) {
        // Returned (not thrown) so the builder sees exactly what to fix and can try again.
        return `Error: ${result.error}\nFix ${filename} and call save_agent_tree again.`;
      }

      addSheetsTools(result.tree.root);
      const title = result.tree.root.name.trim().replace(/\s+/g, " ").split(" ").slice(0, 6).join(" ").slice(0, 60).trimEnd();
      const saved = await ProjectService.getInstance().updateTree(projectId, userId, result.tree, title);
      if (!saved) return "Error: project not found.";

      emitToProject(projectId, "tree-updated", {}); // the open canvas reloads the tree
      return `Saved the workflow "${result.tree.root.name}" to the project. The canvas has been updated.`;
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
