import { configureStore } from "@reduxjs/toolkit";
import chatReducer from "@/store/slices/chatSlice";
import projectReducer from "@/store/slices/projectSlice";

// A function instead of one global store: in Next.js the server renders pages for many users, so each
// browser tab gets its own store (created once in StoreProvider) and no state is shared between users.
export function makeStore() {
  return configureStore({
    reducer: {
      projects: projectReducer,
      chat: chatReducer,
    },
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
