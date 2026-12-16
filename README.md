# Conexus

Conexus is a web application for designing and running multi-agent workflows. Describe a workflow in plain language or assemble it in the visual editor, then save it and run it with new inputs.

## Features

- **Workflow Builder** generates a structured, validated workflow from a conversation.
- **Visual Editor** lets users inspect and connect agents, assign tools, and edit instructions.
- **Execution** runs the saved workflow, streams results, and retains run history by project.
- **Document retrieval** lets agents find relevant passages in uploaded PDFs and project memory. Image attachments are processed by a vision model.
- **Google Workspace integration** supports Gmail, Calendar, and Sheets operations. Write operations require user approval.

## System architecture

The saved `AgentTree` defines each agent's instructions, model, tools, and child agents. It is the shared format used by the Builder, Visual Editor, and execution runtime.

![Technical architecture of Conexus showing the client and server, build and save paths, execution, retrieval, and real-time updates](docs/architecture.svg)

Next.js handles the UI and authenticated API routes. A custom Node.js server hosts Socket.IO for project updates and active canvas nodes. Server-Sent Events carry responses and approval requests for a single run.

- **Build and save.** The LangGraph builder writes and validates an `AgentTree` before saving it. Manual canvas edits use the same schema and persist through the project tree route.
- **Execute.** LangChain runs the saved root agent and exposes child agents as delegation tools. Google writes pause for a decision submitted through `POST /api/agents/approve`. MongoDB stores execution history.
- **Retrieve.** Cohere embeds small document chunks for Pinecone. MongoDB retains larger passages. Project memory and PDF tools combine vector matches with keyword search.

## Getting started

Use Node.js 24 or later. Configure Google OAuth, MongoDB, and the services needed for your workflows using the [setup guide](docs/SETUP.md).

```sh
npm ci
cp .env.example .env.local
```

Fill in `.env.local`, then start the custom server.

```sh
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), sign in, and create a project.

## Repository structure

| Path | Responsibility |
| --- | --- |
| [`src/app/`](src/app) | Pages and API routes |
| [`src/agent/`](src/agent) | Builder routing, agent execution, delegation, and tools |
| [`src/lib/agentTree/`](src/lib/agentTree) | Workflow schema and conversion from canvas nodes and edges |
| [`src/components/canvas/`](src/components/canvas) | Workflow visualization and editing |
| [`src/lib/rag/`](src/lib/rag) | Document indexing and retrieval |
| [`skills/`](skills) | Prompt instructions loaded by the Builder at runtime |
| [`server.mts`](server.mts) | Next.js startup and Socket.IO |

## Validation

```sh
npm run lint
npx tsc --noEmit
```

Use the [manual test plan](docs/TEST_PLAN.md) to verify OAuth, execution, document attachments, and Google write approvals.

## Deployment

Run Conexus on a host that supports a long-running Node.js process, streaming HTTP responses, and WebSockets.

```sh
npm ci
npm run build
npm start
```

Start from the repository root, include `skills/`, and mount writable persistent storage at `workspace/`. Start with one server instance because pending approvals and Socket.IO rooms are kept in process memory. Set `BETTER_AUTH_URL` to the public HTTPS origin and register the corresponding Google OAuth callback. See the [setup guide](docs/SETUP.md) for the required environment variables and deployment checks.
