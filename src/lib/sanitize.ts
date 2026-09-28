// Hidden blocks the user must never see: a reasoning model's <think> thoughts, our <transfer> routing tags,
// and <tool_call> blocks that some open models print as text instead of making a real tool call.
const HIDDEN_TAGS = ["think", "transfer", "tool_call"];

// Lines about the internal hand-off between agents (e.g. "Transferring to the agent builder. Task: ...").
const ROUTING_LINE = /^.*(transfer_to_agent_builder|transferring to the agent builder).*$/gim;

// Removes every hidden block from a complete text. An unclosed <think> hides everything after it,
// and stray closing tags (some models omit the opening <think>) are dropped. Routing lines are removed too,
// so no hand-off text reaches the user or the saved chat log.
export function stripThinking(text: string): string {
  let result = text;
  for (const tag of HIDDEN_TAGS) {
    result = result.replace(new RegExp(`<${tag}>[\\s\\S]*?(</${tag}>|$)`, "g"), "");
    result = result.split(`</${tag}>`).join("");
  }
  return result.replace(ROUTING_LINE, "").replace(/\n{3,}/g, "\n\n").trim();
}

// How many characters at the end of `text` could be the start of `tag` (e.g. "<th" for "<think>").
// Those characters are held back until the next chunk shows whether they really are a tag.
function partialTagLength(text: string, tag: string): number {
  for (let k = Math.min(tag.length - 1, text.length); k > 0; k--) {
    if (text.endsWith(tag.slice(0, k))) return k;
  }
  return 0;
}

// Streaming version of stripThinking. Tags can be split across chunks ("<thi" + "nk>"), so we keep a
// small tail buffer and never emit text while inside an open hidden block.
export function createStreamFilter() {
  let buffer = "";
  let openTag: string | null = null;

  const openers = HIDDEN_TAGS.map((tag) => `<${tag}>`);
  const strayClosers = HIDDEN_TAGS.map((tag) => `</${tag}>`);
  const markers = [...openers, ...strayClosers];

  function run(isFinal: boolean): string {
    let visible = "";

    while (buffer) {
      if (openTag) {
        // Inside a hidden block: drop everything up to its closing tag.
        const closer = `</${openTag}>`;
        const end = buffer.indexOf(closer);
        if (end === -1) {
          buffer = isFinal ? "" : buffer.slice(buffer.length - partialTagLength(buffer, closer));
          break;
        }
        buffer = buffer.slice(end + closer.length);
        openTag = null;
        continue;
      }

      // Outside: find the earliest opening tag or stray closing tag.
      let index = -1;
      let marker = "";
      for (const m of markers) {
        const i = buffer.indexOf(m);
        if (i !== -1 && (index === -1 || i < index)) {
          index = i;
          marker = m;
        }
      }

      if (index === -1) {
        const hold = isFinal ? 0 : Math.max(...markers.map((m) => partialTagLength(buffer, m)));
        visible += buffer.slice(0, buffer.length - hold);
        buffer = buffer.slice(buffer.length - hold);
        break;
      }

      visible += buffer.slice(0, index);
      buffer = buffer.slice(index + marker.length);
      if (openers.includes(marker)) openTag = marker.slice(1, -1);
    }

    return visible;
  }

  return {
    // Add a chunk; returns the text that is safe to show now.
    push(chunk: string): string {
      buffer += chunk;
      return run(false);
    },
    // Call once at the end; returns any held-back text that turned out not to be a tag.
    flush(): string {
      return run(true);
    },
  };
}
