import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { makeHttpRequest } from "@/helpers/makeHttpRequest";
import type { ProjectDTO } from "@/services/ProjectService";

type ProjectState = {
  items: ProjectDTO[];
  isPending: boolean;
  error: string | null;
  hasMore: boolean;
};

const initialState: ProjectState = {
  items: [],
  isPending: false,
  error: null,
  hasMore: false,
};

export const fetchProjects = createAsyncThunk(
  "projects/fetchProjects",
  async ({ skip, limit }: { skip: number; limit: number }) => {
    const data = await makeHttpRequest<{ projects: ProjectDTO[]; hasMore: boolean }>(
      `/api/projects?skip=${skip}&limit=${limit}`
    );
    return { ...data, skip };
  }
);

export const createProject = createAsyncThunk("projects/createProject", async () => {
  return makeHttpRequest<{ id: string }>("/api/projects", { method: "POST" });
});

export const updateProjectName = createAsyncThunk(
  "projects/updateProjectName",
  async ({ id, name }: { id: string; name: string }) => {
    const data = await makeHttpRequest<{ project: ProjectDTO }>(`/api/projects/${id}`, {
      method: "PUT",
      body: { name },
    });
    return data.project;
  }
);

export const deleteProject = createAsyncThunk("projects/deleteProject", async (id: string) => {
  await makeHttpRequest<{ ok: true }>(`/api/projects/${id}`, { method: "DELETE" });
  return id;
});

const projectSlice = createSlice({
  name: "projects",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // fetchProjects: the first page (skip 0) replaces the list, later pages are appended.
      .addCase(fetchProjects.pending, (state) => {
        state.isPending = true;
        state.error = null;
      })
      .addCase(fetchProjects.fulfilled, (state, action) => {
        const { projects, hasMore, skip } = action.payload;
        state.items = skip === 0 ? projects : [...state.items, ...projects];
        state.hasMore = hasMore;
        state.isPending = false;
      })
      .addCase(fetchProjects.rejected, (state, action) => {
        state.isPending = false;
        state.error = action.error.message ?? "Could not load projects";
      })
      // createProject: the page navigates to the new project, so the list itself doesn't change.
      .addCase(createProject.pending, (state) => {
        state.error = null;
      })
      .addCase(createProject.fulfilled, () => {})
      .addCase(createProject.rejected, (state, action) => {
        state.error = action.error.message ?? "Could not create project";
      })
      // updateProjectName: replace the renamed project in the list if it is there.
      .addCase(updateProjectName.pending, (state) => {
        state.error = null;
      })
      .addCase(updateProjectName.fulfilled, (state, action) => {
        const updated = action.payload;
        state.items = state.items.map((p) => (p.id === updated.id ? updated : p));
      })
      .addCase(updateProjectName.rejected, (state, action) => {
        state.error = action.error.message ?? "Could not rename project";
      })
      // deleteProject: remove the card from the list.
      .addCase(deleteProject.fulfilled, (state, action) => {
        state.items = state.items.filter((p) => p.id !== action.payload);
      });
  },
});

export default projectSlice.reducer;
