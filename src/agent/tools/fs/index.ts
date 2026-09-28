import { promises as fs } from "fs";
import path from "path";
import { tool } from "@langchain/core/tools";
import { glob } from "glob";
import { z } from "zod";
import { getProjectId, getWorkspaceRoot, resolveSafe } from "@/agent/workspace";

const MAX_GLOB_RESULTS = 100;
const MAX_GREP_RESULTS = 50;

// Tool errors are returned as text (not thrown) so the agent can read them and try again.
function errorText(error: unknown): string {
  return `Error: ${error instanceof Error ? error.message : String(error)}`;
}

// Files matching a glob pattern, as paths relative to the workspace. Patterns that try to leave the
// workspace ("../**", "/etc/*") are rejected, and every match is checked again with resolveSafe.
async function globInWorkspace(projectId: string, pattern: string): Promise<string[]> {
  if (path.isAbsolute(pattern) || pattern.split(/[\\/]/).includes("..")) {
    throw new Error(`Pattern "${pattern}" is outside the project workspace and was rejected`);
  }
  const root = getWorkspaceRoot(projectId);
  const matches = await glob(pattern, { cwd: root, nodir: true });
  for (const rel of matches) resolveSafe(projectId, rel); // throws if a match is somehow outside
  return matches.sort();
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
  async ({ path: relPath, offset, limit }, config) => {
    try {
      const file = resolveSafe(getProjectId(config), relPath);
      const lines = (await fs.readFile(file, "utf8")).split("\n");
      const end = Math.min(offset + limit, lines.length);
      // The note tells the agent which part it saw, so it can ask for the next part of a long file.
      return `${lines.slice(offset, end).join("\n")}\n[lines ${offset}-${end} of ${lines.length}]`;
    } catch (error) {
      return errorText(error);
    }
  },
  {
    name: "read_file",
    description:
      "Read a text file from the project workspace (200 lines at a time by default; use offset to read further).",
    schema: z.object({
      path: z.string().describe("Relative file path, e.g. notes/plan.md"),
      offset: z.number().int().min(0).default(0).describe("First line to read (0-based)"),
      limit: z.number().int().min(1).max(1000).default(200).describe("How many lines to read"),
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

export const globFilesTool = tool(
  async ({ pattern }, config) => {
    try {
      const matches = await globInWorkspace(getProjectId(config), pattern);
      if (matches.length === 0) return "No files match.";
      const shown = matches.slice(0, MAX_GLOB_RESULTS).join("\n");
      return matches.length > MAX_GLOB_RESULTS
        ? `${shown}\n[showing ${MAX_GLOB_RESULTS} of ${matches.length} files]`
        : shown;
    } catch (error) {
      return errorText(error);
    }
  },
  {
    name: "glob_files",
    description: "List files in the project workspace that match a glob pattern (max 100), e.g. **/*.md",
    schema: z.object({
      pattern: z.string().describe("Glob pattern relative to the workspace, e.g. memory/**/*.md"),
    }),
  }
);

export const grepFilesTool = tool(
  async ({ regex, globPattern }, config) => {
    try {
      const projectId = getProjectId(config);
      let re: RegExp;
      try {
        re = new RegExp(regex);
      } catch {
        return `Error: "${regex}" is not a valid regular expression`;
      }

      const results: string[] = [];
      for (const rel of await globInWorkspace(projectId, globPattern ?? "**/*")) {
        const lines = (await fs.readFile(resolveSafe(projectId, rel), "utf8")).split("\n");
        for (let i = 0; i < lines.length && results.length < MAX_GREP_RESULTS; i++) {
          if (re.test(lines[i])) results.push(`${rel}:${i + 1}: ${lines[i].trim()}`);
        }
        if (results.length >= MAX_GREP_RESULTS) break;
      }

      if (results.length === 0) return "No matches.";
      return results.length >= MAX_GREP_RESULTS
        ? `${results.join("\n")}\n[stopped at ${MAX_GREP_RESULTS} matches]`
        : results.join("\n");
    } catch (error) {
      return errorText(error);
    }
  },
  {
    name: "grep_files",
    description:
      "Search file contents in the project workspace with a regular expression. Returns file:line: text (max 50).",
    schema: z.object({
      regex: z.string().describe("JavaScript regular expression, e.g. invoice|receipt"),
      globPattern: z.string().optional().describe("Only search files matching this glob (default **/*)"),
    }),
  }
);
