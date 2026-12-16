import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { ChatMessage } from "@/lib/chatHistory";

export default function ExecutionMessage({ message }: { message: ChatMessage }) {
  return (
    <div className={`rounded-lg px-3 py-2 text-sm ${message.role === "user" ? "ml-10 conexus-prompt-bubble text-foreground sm:ml-16" : "mr-8 bg-transparent text-foreground sm:mr-16"}`}>
      {message.role === "assistant" ? (
        <div className="space-y-2 break-words [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-5 [&_pre]:overflow-x-auto [&_table]:w-full [&_td]:border [&_td]:px-2 [&_th]:border [&_th]:px-2 [&_ul]:list-disc [&_ul]:pl-5">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content || "…"}</ReactMarkdown>
        </div>
      ) : (
        <p className="whitespace-pre-wrap">{message.content}</p>
      )}
    </div>
  );
}
