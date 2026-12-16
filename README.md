# Conexus

Conexus turns plain-English requests into editable multi-agent workflows. Build a workflow from a prompt or assemble it on the visual canvas, then run the saved workflow with new inputs.

- **Workflow Builder** generates a validated agent tree from a conversation.
- **Visual Editor** displays agents, models, and tools and lets you edit their settings and connections.
- **Execution** runs the saved tree, streams the result, and asks for approval before Google writes.

## Run locally

Use Node.js 24 or later. Copy the environment template and follow the [setup guide](docs/SETUP.md) for Google OAuth, MongoDB, and model credentials.

```sh
npm ci
cp .env.example .env.local
```

Fill in `.env.local`, then run `npm run dev` and open [localhost:3000](http://localhost:3000).

## System architecture

The saved `AgentTree` connects workflow generation, visual editing, and execution. Conexus stores it with the project in MongoDB.

```mermaid
flowchart LR
    subgraph Client["Browser"]
        UI["Next.js workspace<br/>Builder · React Flow editor · Execution"]
    end

    subgraph Server["Custom Node.js server"]
        API["Next.js API routes<br/>Better Auth session and project ownership checks"]
        Builder["LangGraph builder<br/>Memory agent → workflow builder"]
        Save["AgentTree validation and persistence"]
        Run["LangChain execution<br/>Root agent delegates to child agents"]
        Approval["Google write approval<br/>Pending decisions held in memory"]
        Retrieval["Document indexing and retrieval"]
        Realtime["Socket.IO project events"]
    end

    subgraph Storage["Data stores"]
        Mongo[("MongoDB<br/>Projects, execution history,<br/>auth data and document passages")]
        Disk[("Project workspace<br/>Builder chat logs, plans and files")]
        Pinecone[("Pinecone<br/>Document chunk vectors")]
    end

    subgraph Providers["External services"]
        Models["Fireworks / Cerebras"]
        Google["Google OAuth · Gmail · Calendar · Sheets"]
        Search["Exa web search"]
        Cohere["Cohere embeddings"]
    end

    UI -->|"Prompts, edits, uploads and approval decisions"| API
    API -->|"SSE through build and run requests"| UI
    Realtime -->|"Canvas updates and active nodes"| UI
    API <-->|"Sign-in and consent"| Google
    API -->|"Build request"| Builder
    API -->|"Save canvas edits"| Save
    Builder -->|"Validate generated workflow"| Save
    Save -->|"Save AgentTree"| Mongo
    Builder <-->|"Read and write project files"| Disk
    Builder -.->|"Plan and workflow updates"| Realtime
    API -->|"Execute saved workflow"| Run
    Run <-->|"Read AgentTree and save run history"| Mongo
    Run -.->|"Agent and tool activity"| Realtime
    Builder --> Models
    Run --> Models
    Run -->|"Read sheet rows"| Google
    Run -->|"Request write approval"| Approval
    API -->|"Resolve approval"| Approval
    Run -->|"Writes after approval"| Google
    Run --> Search
    API -->|"Read uploaded images"| Models
    API -->|"Index PDFs and image descriptions"| Retrieval
    Builder -->|"Search project memory"| Retrieval
    Run -->|"Search via configured tools"| Retrieval
    Retrieval --> Cohere
    Retrieval <--> Pinecone
    Retrieval <--> Mongo
```

Google write tools ask for approval through the active SSE stream. The browser submits the decision through a separate API request. Approved writes proceed through the original tool call.

### Code map

| Area | Location |
| --- | --- |
| Builder routing and workflow generation | [src/agent/graph.ts](src/agent/graph.ts) |
| Shared workflow schema | [src/lib/agentTree/schema.ts](src/lib/agentTree/schema.ts) |
| Visual editor and canvas-to-tree conversion | [src/components/canvas](src/components/canvas) and [src/lib/agentTree/treeFromCanvas.ts](src/lib/agentTree/treeFromCanvas.ts) |
| Saved workflow execution and delegation | [src/agent/executeTree.ts](src/agent/executeTree.ts) |
| Custom Next.js server and Socket.IO | [server.mts](server.mts) |

## Deploy

Use a host that can run a long-lived Node.js process and forward WebSocket connections. Install with `npm ci`, build with `npm run build`, and start with `npm start`. Start from the repository root so the builder can load its prompt files from `skills/`.

Start with one instance. Pending approvals and Socket.IO rooms are held in memory. Mount persistent writable storage at `workspace/`, which holds builder chat logs and project files. MongoDB stores projects and execution history.

Set `BETTER_AUTH_URL` to your public HTTPS origin and register its Google OAuth callback. See the [setup guide](docs/SETUP.md) and [manual smoke tests](docs/TEST_PLAN.md).
