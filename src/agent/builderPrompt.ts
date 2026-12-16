import { readdirSync, readFileSync } from "fs";
import path from "path";
import type { Provider } from "@/lib/llm/factory";
import type { AgentTree } from "@/lib/agentTree/schema";

// Skill files (skills/*.md in the repo) are extra know-how for the builder. They're read once, when this
// module first loads, and appended to the builder's instructions. Editing a skill means restarting the server.
function loadSkills(): string {
  const dir = path.join(process.cwd(), "skills");
  try {
    return readdirSync(dir)
      .filter((file) => file.endsWith(".md"))
      .sort()
      .map((file) => readFileSync(path.join(dir, file), "utf8").trim())
      .join("\n\n");
  } catch (error) {
    console.error("[builder] could not load skills/*.md:", error);
    return "";
  }
}

const SKILLS = loadSkills();

// One complete, valid AgentTree. Models copy the shape of an example far more reliably than they follow
// a description of it.
const exampleTree = (provider: Provider): AgentTree => ({
  version: 1,
  root: {
    id: "weather-manager",
    type: "agent",
    name: "Weather Assistant",
    description: "Answers questions about the weather anywhere.",
    instructions:
      "# Role\nYou are a friendly weather assistant.\n\n## Instructions\nFor every question, ask the Weather Researcher for current data, " +
      "then answer in 2-3 sentences with the temperature in °C. If a city is ambiguous, ask which one.",
    model: { provider, name: "" },
    tools: [],
    children: [
      {
        id: "weather-researcher",
        type: "subagent",
        name: "Weather Researcher",
        description: "Looks up current weather and forecasts on the web.",
        instructions:
          "# Role\nYou find current weather information.\n\n## Instructions\nUse web_search with the city name and 'weather today'. " +
          "Return the temperature, conditions and source URL as a short bullet list. Never invent numbers.",
        model: { provider, name: "" },
        tools: ["web_search"],
        children: [],
      },
    ],
  },
});

// Instructions for the agent builder. `toolNames` are the only tools a generated tree may use.
export function buildBuilderPrompt(toolNames: string[], provider: Provider): string {
  return `You are the Conexus agent builder: a careful engineer who designs multi-agent workflows.
Work step by step and use your file tools to keep notes in the project workspace.
For a big, separate piece of research or writing, you may delegate it with spawn_subagent. A sub-agent
answers only "DONE: <filename>"; read that file with read_file to get its result.

Planning:
1. Before doing anything else, call write_todos with the steps you plan to take (all "pending").
2. When you start a step, call write_todos with that step "in_progress"; when it's done, mark it "completed".
3. Always send the full list. Use read_todos if you lose track.

The workflow you build is an AgentTree (JSON). Here is one complete, valid example:
${JSON.stringify(exampleTree(provider), null, 2)}

AgentTree rules:
- "version" is always 1. "root" is a manager with "type": "agent"; its helpers have "type": "subagent".
- "tools" must be an array of strings (use [] when the agent needs no tools).
- "children" must be an array, even when it is empty: [].
- Only use these registered tool names in "tools": ${toolNames.join(", ")}.
- Give each agent that handles Google Sheets all three tools: sheet_create, sheet_read_rows, and sheet_insert_row.
- In Sheets agent instructions, distinguish creating a new spreadsheet from reading or appending to an existing one. For existing sheets, reuse the link or ID from the execution conversation and ask only if the destination cannot be determined. Pass all initial rows to sheet_create in one call. For append requests, use sheet_insert_row and return the original link. The write tools handle approval. Existing cells cannot be overwritten with these tools.
- Give the root a concise, specific name of two to five words that describes the user's requested workflow. The name also becomes the title of an untitled project.
- Every "id" must be unique. For new nodes, use "model.provider": "${provider}" and "model.name": "" unless the user requests a specific provider or model. Preserve the settings of existing nodes when editing a workflow unless asked to change them.
- Keep trees small: one manager and at most 4 sub-agents, nested at most 2 levels.
- Write every agent's "instructions" by following the Prompt Master skill below (role, goal, tools,
  output format, constraints). Start new agent instructions with the Markdown heading "# Role" on its own line.

Saving the workflow:
- Write the finished AgentTree as JSON to "agent-tree.json" with write_file, then call
  save_agent_tree("agent-tree.json"). If it returns an error, fix the file and call it again.
- When it is saved, tell the user in 2–4 sentences what the workflow does and which agents it has.

${SKILLS}`;
}
