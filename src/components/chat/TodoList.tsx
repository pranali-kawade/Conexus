"use client";

import { CheckCircle2, Circle, Loader2 } from "lucide-react";
import { useAppSelector } from "@/store/hooks";

// The agent builder's plan, shown above the chat while it works. Empty list → nothing rendered.
export default function TodoList() {
  const todos = useAppSelector((state) => state.chat.todos);
  if (todos.length === 0) return null;

  const done = todos.filter((t) => t.status === "completed").length;

  return (
    <div className="border-b bg-muted/40 px-4 py-3">
      <p className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground">
        PLAN · {done}/{todos.length}
      </p>
      <ul className="space-y-1 text-sm">
        {todos.map((todo) => (
          <li key={todo.id} className="flex items-start gap-2">
            {todo.status === "completed" && <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />}
            {todo.status === "in_progress" && <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin text-primary-foreground" />}
            {todo.status === "pending" && <Circle className="mt-0.5 size-4 shrink-0 text-muted-foreground" />}
            <span className={todo.status === "completed" ? "text-muted-foreground line-through" : ""}>{todo.content}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
