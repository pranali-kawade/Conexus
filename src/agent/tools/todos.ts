import { promises as fs } from "fs";
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { getProjectId, resolveSafe } from "@/agent/workspace";
import { emitToProject } from "@/lib/socket";

const todoSchema = z.object({
  id: z.string(),
  content: z.string(),
  status: z.enum(["pending", "in_progress", "completed"]),
});

export type Todo = z.infer<typeof todoSchema>;

const TODOS_FILE = "todos.json";

// Reads workspace/<projectId>/todos.json; a missing or broken file counts as an empty list.
export async function readTodos(projectId: string): Promise<Todo[]> {
  try {
    const parsed = z.array(todoSchema).safeParse(JSON.parse(await fs.readFile(resolveSafe(projectId, TODOS_FILE), "utf8")));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

export const writeTodosTool = tool(
  async ({ todos }, config) => {
    try {
      const projectId = getProjectId(config);
      await fs.mkdir(resolveSafe(projectId, "."), { recursive: true });
      await fs.writeFile(resolveSafe(projectId, TODOS_FILE), JSON.stringify(todos, null, 2), "utf8");
      emitToProject(projectId, "update-todos", { todos });
      const done = todos.filter((t) => t.status === "completed").length;
      return `Saved ${todos.length} todos (${done} completed).`;
    } catch (error) {
      return `Error: could not save todos: ${(error as Error).message}`;
    }
  },
  {
    name: "write_todos",
    description:
      "Replace your to-do list. Always send the FULL list. Mark exactly one item in_progress while you work on it, " +
      "and completed when it's done.",
    schema: z.object({ todos: z.array(todoSchema) }),
  }
);

export const readTodosTool = tool(
  async (_input, config) => {
    try {
      const todos = await readTodos(getProjectId(config));
      return todos.length === 0 ? "No todos yet." : JSON.stringify(todos, null, 2);
    } catch (error) {
      return `Error: could not read todos: ${(error as Error).message}`;
    }
  },
  {
    name: "read_todos",
    description: "Read your current to-do list.",
    schema: z.object({}),
  }
);
