import { HumanMessage, ToolMessage } from "@langchain/core/messages";
import { tool, type StructuredToolInterface } from "@langchain/core/tools";
import {
  Annotation,
  Command,
  END,
  MessagesAnnotation,
  START,
  StateGraph,
  type LangGraphRunnableConfig,
} from "@langchain/langgraph";
import { createAgent, summarizationMiddleware } from "langchain";
import { z } from "zod";
import { toolMonitoringMiddleware } from "@/agent/middleware/toolMonitoring";
import { searchMemoryTool } from "@/agent/tools/rag";
import { saveAgentTreeTool } from "@/agent/tools/saveAgentTree";
import { FS_TOOLS, spawnSubagentTool } from "@/agent/tools/subagent";
import { readTodos, readTodosTool, writeTodosTool, type Todo } from "@/agent/tools/todos";
import { ANSWER_TAG, getLargeModel, getSmallModel, MAX_TOKENS } from "@/lib/llm/factory";

// Graph state shared by both agents:
//   messages  – the conversation for this run (MessagesAnnotation merges new messages by id)
//   projectId – whose workspace the tools may touch
//   todos     – the builder's to-do list (replaced as a whole on every update)
export const GraphState = Annotation.Root({
  ...MessagesAnnotation.spec,
  projectId: Annotation<string>,
  todos: Annotation<Todo[]>({ reducer: (_old, next) => next, default: () => [] }),
});

type State = typeof GraphState.State;

const TRANSFER_TOOL = "transfer_to_agent_builder";

// A typed constant rather than an inline array: createAgent infers inline arrays as exact tuples, and this
// mix of tool types then matches none of its overloads.
const BUILDER_TOOLS: StructuredToolInterface[] = [
  ...FS_TOOLS,
  spawnSubagentTool,
  writeTodosTool,
  readTodosTool,
  saveAgentTreeTool,
];

const MEMORY_AGENT_PROMPT = `You are the Conexus memory agent: a lightweight assistant for everyday questions.
Answer from the memory below. If the answer may be in older conversations or uploaded documents, call
search_memory first.
If the user asks to create, build, change or fix agents, workflows or an agent tree, do NOT do it yourself:
call ${TRANSFER_TOOL} with a short summary of what they want. For everything else, answer directly.
Never mention the transfer, the other agent or tool names to the user.`;

const AGENT_BUILDER_PROMPT = `You are the Conexus agent builder: a careful engineer who designs multi-agent
workflows. Work step by step and use your file tools to keep notes in the project workspace.
For a big, separate piece of research or writing, you may delegate it with spawn_subagent. A sub-agent
answers only "DONE: <filename>"; read that file with read_file to get its result.

Planning:
1. Before doing anything else, call write_todos with the steps you plan to take (all "pending").
2. When you start a step, call write_todos with that step "in_progress"; when it's done, mark it "completed".
3. Always send the full list. Use read_todos if you lose track.

Saving the workflow:
- Write the finished AgentTree as JSON to "agent-tree.json" with write_file, then call
  save_agent_tree("agent-tree.json"). If it returns an error, fix the file and call it again.
- When it is saved, tell the user in 2–4 sentences what the workflow does and which agents it has.`;

// Hand-off tool. returnDirect ends the memory agent's loop right after this call (no extra LLM call);
// the graph then routes to agentBuilder.
const transferToAgentBuilder = tool(async ({ task }) => `Transferring to the agent builder. Task: ${task}`, {
  name: TRANSFER_TOOL,
  description: "Hand the conversation to the agent builder when the user wants to create or modify agents or workflows.",
  schema: z.object({ task: z.string().describe("Short summary of what the user wants built or changed") }),
  returnDirect: true,
});

// LangChain's built-in summarization middleware: once a run reaches 15 messages (e.g. many tool calls), the
// oldest ones are summarized by the small model into one message and the last 6 are kept as they are.
function messageSummarization() {
  return summarizationMiddleware({
    model: getSmallModel(MAX_TOKENS.summary),
    trigger: { messages: 15 },
    keep: { messages: 6 },
  });
}

// The memory context (Memory.md + today's log) is assembled by the chat route and passed in the run config.
function memoryContext(config: LangGraphRunnableConfig): string {
  const context: unknown = config.configurable?.memoryContext;
  return typeof context === "string" ? context : "";
}

// memoryAgent: cheap model, answers from memory, hands off building work.
async function memoryAgentNode(state: State, config: LangGraphRunnableConfig) {
  const agent = createAgent({
    model: getSmallModel(undefined, [ANSWER_TAG]),
    tools: [searchMemoryTool, transferToAgentBuilder],
    systemPrompt: `${MEMORY_AGENT_PROMPT}\n\n${memoryContext(config)}`,
    middleware: [toolMonitoringMiddleware, messageSummarization()],
  });
  const result = await agent.invoke({ messages: state.messages }, config);

  // Hand-off with a Command: if the last thing the agent did was call the transfer tool, go to
  // agentBuilder; otherwise the run ends. `update` is applied to the state before moving on.
  const last = result.messages[result.messages.length - 1];
  const handedOff = ToolMessage.isInstance(last) && last.name === TRANSFER_TOOL;
  return new Command({ goto: handedOff ? "agentBuilder" : END, update: { messages: result.messages } });
}

// agentBuilder: the larger model, a deep agent with file tools. It sees the user's messages plus the
// memory agent's hand-off note (not the memory agent's internal tool calls).
async function agentBuilderNode(state: State, config: LangGraphRunnableConfig) {
  const handoff = [...state.messages]
    .reverse()
    .find((m) => ToolMessage.isInstance(m) && m.name === TRANSFER_TOOL);
  const note = handoff ? `\n\nHand-off note from the memory agent: ${handoff.text}` : "";

  const agent = createAgent({
    model: getLargeModel(undefined, [ANSWER_TAG]),
    tools: BUILDER_TOOLS,
    systemPrompt: `${AGENT_BUILDER_PROMPT}${note}\n\n${memoryContext(config)}`,
    middleware: [toolMonitoringMiddleware, messageSummarization()],
  });
  const userMessages = state.messages.filter((m) => HumanMessage.isInstance(m));
  const result = await agent.invoke({ messages: userMessages }, config);
  // The builder kept its plan in todos.json; copy the final list into the graph state.
  return { messages: result.messages, todos: await readTodos(state.projectId) };
}

// memoryAgent routes itself with Command, so it has no outgoing edges; `ends` just lists where it may go.
export function buildGraph() {
  return new StateGraph(GraphState)
    .addNode("memoryAgent", memoryAgentNode, { ends: ["agentBuilder", END] })
    .addNode("agentBuilder", agentBuilderNode)
    .addEdge(START, "memoryAgent")
    .addEdge("agentBuilder", END)
    .compile();
}
