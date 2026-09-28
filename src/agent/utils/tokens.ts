// Rough token count: about 4 bytes of UTF-8 text per token. Good enough for thresholds, no tokenizer needed.
export function estimateTokens(text: string): number {
  return Math.ceil(new TextEncoder().encode(text).length / 4);
}
