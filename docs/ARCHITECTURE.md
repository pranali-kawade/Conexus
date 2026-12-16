# Conexus architecture

The [README diagram](../README.md#system-architecture) shows the runtime and storage boundaries. The editable SVG source is [conexus-system-architecture.svg](conexus-system-architecture.svg). The sequences below show how those components work together.

## Build, edit, and save

```mermaid
sequenceDiagram
    actor User
    participant UI as Workspace
    participant API as Next.js API
    participant Graph as LangGraph builder
    participant Disk as Project filesystem
    participant DB as MongoDB

    User->>UI: Describe a workflow
    UI->>API: POST /api/agents/stream
    API->>DB: Check project ownership
    API->>Disk: Read project memory and append user turn
    API->>Graph: Run memory agent and route to builder
    Graph-->>UI: Socket.IO plan updates
    Graph->>Disk: Write agent-tree.json
    Graph->>Graph: Parse and validate AgentTree with Zod
    Graph->>DB: Save validated AgentTree
    Graph-->>UI: Socket.IO tree-updated event
    UI->>API: Fetch updated project
    API->>DB: Read saved AgentTree
    API-->>UI: Return tree for React Flow
    API-->>UI: Stream Builder reply over SSE
    API->>Disk: Append Builder reply
    opt User saves canvas edits
        User->>UI: Connect or edit agents and tools
        UI->>UI: Convert connected nodes and edges into AgentTree
        UI->>API: PUT /api/projects/[projectId]/tree
        API->>DB: Save tree after validation and ownership check
    end
```

The Builder flow lives in [graph.ts](../src/agent/graph.ts). The [save tool](../src/agent/tools/saveAgentTree.ts) returns validation errors to the Builder so it can correct its JSON. The visual editor uses [treeFromCanvas.ts](../src/lib/agentTree/treeFromCanvas.ts) and the same server-side schema.

## Run a workflow with approval

```mermaid
sequenceDiagram
    actor User
    participant UI as Execution tab
    participant API as Next.js API
    participant DB as MongoDB
    participant Engine as LangChain agents
    participant Approval as In-process approval
    participant Google as Google API

    User->>UI: Run a request
    UI->>API: POST /api/agents/execute
    API->>DB: Check ownership and load saved tree and recent history
    API->>Engine: Run root agent with its configured model and tools
    Engine->>Engine: Delegate to child agents as needed
    Engine-->>UI: Socket.IO events for activity
    opt A tool proposes a Google write
        Engine->>Approval: Register the decision and wait
        API-->>UI: SSE approval request with proposed action
        User->>UI: Approve or decline
        UI->>API: POST /api/agents/approve
        API->>Approval: Resolve the decision for the signed-in user
        alt Approved while run is active
            Approval-->>Engine: Approved
            Engine->>Google: Perform the requested write
            Google-->>Engine: Return result
        else Declined, expired, or canceled
            Approval-->>Engine: Denied
        end
    end
    Engine-->>API: Answer tokens and final result
    API-->>UI: SSE response, or streamed error
    API->>DB: Persist the execution turn
```

The [Execution route](../src/app/api/agents/execute/route.ts) loads the saved tree before [executeTree.ts](../src/agent/executeTree.ts) creates the agent hierarchy. [writeApproval.ts](../src/lib/google/writeApproval.ts) matches decisions to the signed-in user and expires requests after two minutes.

## Retrieval and operational behavior

- **Indexing.** The [upload route](../src/app/api/rag/upload/route.ts) extracts text from PDFs or uses Fireworks to describe images. [Ingestion](../src/lib/rag/ingest.ts) stores larger passages in MongoDB and embeds their smaller chunks with Cohere for Pinecone. Identical text in the same project is skipped.
- **Search fallback.** [Retrieval](../src/lib/rag/retrieve.ts) combines vector search with keyword search. If vector search fails, keyword search can still retrieve passages from MongoDB.
- **Run failures.** Request validation and project lookup happen before the execution stream opens. A later provider or runtime failure can reach the browser as an SSE error after the initial HTTP response. Canceling the run also cancels pending approvals.
- **Runtime boundary.** The custom server hosts Next.js, agent runs, and Socket.IO in one Node.js process. Pending approvals and socket rooms are process-local. Application code does not provision a VPC, worker queue, or dead-letter queue. A deployment needs durable storage for the project filesystem, plus MongoDB and Pinecone.
