import { promises as fs } from "fs";
import path from "path";
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { getProjectId, resolveSafe } from "@/agent/workspace";

// Tool errors are returned as text (not thrown) so the agent can read them and try again.
function errorText(error: unknown): string {
  return `Error: ${error instanceof Error ? error.message : String(error)}`;
}

export const writeFileTool = tool(
  async ({ path: relPath, content }, config) => {
    try {
      const file = resolveSafe(getProjectId(config), relPath);
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, content, "utf8");
      return `Wrote ${content.length} characters to ${relPath}`;
    } catch (error) {
      return errorText(error);
    }
  },
  {
    name: "write_file",
    description: "Create or overwrite a text file in the project workspace. Paths are relative to the workspace.",
    schema: z.object({
      path: z.string().describe("Relative file path, e.g. notes/plan.md"),
      content: z.string().describe("Full file content"),
    }),
  }
);

export const readFileTool = tool(
  async ({ path: relPath }, config) => {
    try {
      const file = resolveSafe(getProjectId(config), relPath);
      return await fs.readFile(file, "utf8");
    } catch (error) {
      return errorText(error);
    }
  },
  {
    name: "read_file",
    description: "Read a text file from the project workspace. Paths are relative to the workspace.",
    schema: z.object({
      path: z.string().describe("Relative file path, e.g. notes/plan.md"),
    }),
  }
);

export const appendFileTool = tool(
  async ({ path: relPath, content }, config) => {
    try {
      const file = resolveSafe(getProjectId(config), relPath);
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.appendFile(file, content, "utf8");
      return `Appended ${content.length} characters to ${relPath}`;
    } catch (error) {
      return errorText(error);
    }
  },
  {
    name: "append_file",
    description: "Add text to the end of a file in the project workspace (the file is created if missing).",
    schema: z.object({
      path: z.string().describe("Relative file path, e.g. notes/log.md"),
      content: z.string().describe("Text to add at the end"),
    }),
  }
);
