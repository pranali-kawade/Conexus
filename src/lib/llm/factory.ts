import { ChatCerebras } from "@langchain/cerebras";
import type { BaseChatModel } from "@langchain/core/language_models/chat_models";
import { ChatFireworks } from "@langchain/fireworks";

export type Provider = "fireworks" | "cerebras";

// Token caps from our API budget rules.
export const MAX_TOKENS = {
  chat: 1024,
  summary: 512,
  agentTree: 4096,
} as const;

// Default model per provider (used when a caller doesn't name one, e.g. an AgentTree node without a model name).
const DEFAULT_MODELS: Record<Provider, string | undefined> = {
  fireworks: process.env.FIREWORKS_MODEL,
  cerebras: process.env.CEREBRAS_MODEL,
};

// Returns a LangChain chat model. The API keys are read by the provider packages from
// FIREWORKS_API_KEY / CEREBRAS_API_KEY.
export function getModel(provider: Provider, modelName?: string, maxTokens: number = MAX_TOKENS.chat): BaseChatModel {
  const model = modelName || DEFAULT_MODELS[provider];
  if (!model) {
    throw new Error(`No model name given and ${provider.toUpperCase()}_MODEL is not set in .env.local`);
  }

  // maxRetries: 1 because LangChain's default (6 retries) can burn our free-tier quota on a single error.
  const common = { model, maxTokens, maxRetries: 1, temperature: 0.2 };

  switch (provider) {
    case "fireworks":
      return new ChatFireworks(common);
    case "cerebras":
      return new ChatCerebras(common);
  }
}

function defaultProvider(): Provider {
  return process.env.LLM_PROVIDER === "cerebras" ? "cerebras" : "fireworks";
}

// Cheap model: memoryAgent, summaries and compression.
export function getSmallModel(maxTokens: number = MAX_TOKENS.chat): BaseChatModel {
  if (!process.env.LLM_SMALL_MODEL) throw new Error("LLM_SMALL_MODEL is not set in .env.local");
  return getModel(defaultProvider(), process.env.LLM_SMALL_MODEL, maxTokens);
}

// Larger model: only the agentBuilder uses it.
export function getLargeModel(maxTokens: number = MAX_TOKENS.agentTree): BaseChatModel {
  if (!process.env.LLM_LARGE_MODEL) throw new Error("LLM_LARGE_MODEL is not set in .env.local");
  return getModel(defaultProvider(), process.env.LLM_LARGE_MODEL, maxTokens);
}
