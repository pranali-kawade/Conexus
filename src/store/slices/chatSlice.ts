import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { makeHttpRequest } from "@/helpers/makeHttpRequest";
import type { Todo } from "@/agent/tools/todos";
import type { ChatMessage } from "@/lib/chatHistory";

type ChatState = {
  messages: ChatMessage[];
  isStreaming: boolean;
  todos: Todo[]; // the agent builder's live plan, replaced by each `update-todos` socket event
};

const initialState: ChatState = {
  messages: [],
  isStreaming: false,
  todos: [],
};

export const fetchHistory = createAsyncThunk("chat/fetchHistory", async (projectId: string) => {
  const data = await makeHttpRequest<{ messages: ChatMessage[] }>(
    `/api/chat-history?projectId=${encodeURIComponent(projectId)}`
  );
  return data.messages;
});

const chatSlice = createSlice({
  name: "chat",
  initialState,
  reducers: {
    addMessage: (state, action: PayloadAction<ChatMessage>) => {
      state.messages.push(action.payload);
    },
    // Adds streamed text to the last message (the assistant answer being written).
    appendContent: (state, action: PayloadAction<string>) => {
      const last = state.messages[state.messages.length - 1];
      if (last) last.content += action.payload;
    },
    clearMessages: (state) => {
      state.messages = [];
    },
    setStreaming: (state, action: PayloadAction<boolean>) => {
      state.isStreaming = action.payload;
    },
    setTodos: (state, action: PayloadAction<Todo[]>) => {
      state.todos = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchHistory.fulfilled, (state, action) => {
      state.messages = action.payload;
    });
  },
});

export const { addMessage, appendContent, clearMessages, setStreaming, setTodos } = chatSlice.actions;
export default chatSlice.reducer;
