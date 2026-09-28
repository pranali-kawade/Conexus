import {
  Annotation,
  END,
  MessagesAnnotation,
  START,
  StateGraph,
  type LangGraphRunnableConfig,
} from "@langchain/langgraph";
import { createAgent } from "langchain";
import { appendFileTool, globFilesTool, grepFilesTool, readFileTool, writeFileTool } from "@/agent/tools/fs";
import { searchMemoryTool } from "@/agent/tools/rag";
import { getLargeModel, getSmallModel } from "@/lib/llm/factory";

export type Todo = { id: string; content: string; status: "pending" | "in_progress" | "completed" };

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

const MEMORY_AGENT_PROMPT = `You are the Conexus memory agent: a lightweight assistant for everyday questions.
Answer from the memory below. If the answer may be in older conversations or uploaded documents, call
search_memory first.`;

const AGENT_BUILDER_PROMPT = `You are the Conexus agent builder: a careful engineer who designs multi-agent
workflows. Work step by step and use your file tools to keep notes in the project workspace.`;

// The memory context (Memory.md + today's log) is assembled by the chat route and passed in the run config.
function memoryContext(config: LangGraphRunnableConfig): string {
  const context: unknown = config.configurable?.memoryContext;
  return typeof context === "string" ? context : "";
}

// memoryAgent: cheap model, answers from memory.
async function memoryAgentNode(state: State, config: LangGraphRunnableConfig) {
  const agent = createAgent({
    model: getSmallModel(),
    tools: [searchMemoryTool],
    systemPrompt: `${MEMORY_AGENT_PROMPT}\n\n${memoryContext(config)}`,
  });
  const result = await agent.invoke({ messages: state.messages }, config);
  return { messages: result.messages };
}

// agentBuilder: the larger model, a deep agent with file tools.
async function agentBuilderNode(state: State, config: LangGraphRunnableConfig) {
  const agent = createAgent({
    model: getLargeModel(),
    tools: [writeFileTool, readFileTool, appendFileTool, globFilesTool, grepFilesTool],
    systemPrompt: `${AGENT_BUILDER_PROMPT}\n\n${memoryContext(config)}`,
  });
  const result = await agent.invoke({ messages: state.messages }, config);
  return { messages: result.messages };
}

export function buildGraph() {
  return new StateGraph(GraphState)
    .addNode("memoryAgent", memoryAgentNode)
    .addNode("agentBuilder", agentBuilderNode)
    .addEdge(START, "memoryAgent")
    .addEdge("memoryAgent", END)
    .addEdge("agentBuilder", END)
    .compile();
}
