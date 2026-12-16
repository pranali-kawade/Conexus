# Conexus

Conexus is a web application for designing and running multi-agent workflows. Describe a workflow in plain language or assemble it in the visual editor, then save it and run it with new inputs.

## Why Conexus?

The name comes from the Latin *cōnexus*, meaning “connection” or “joining together.” It reflects how Conexus orchestrates a workflow: a root agent can delegate to specialist agents, each with its own instructions and tools, and use their results to answer one request.

## Features

- **Workflow Builder** generates a structured, validated workflow from a conversation.
- **Visual Editor** lets users inspect and connect agents, assign tools, and edit instructions.
- **Execution** runs the saved workflow, streams results, and retains run history by project.
- **Document retrieval** lets agents find relevant passages in uploaded PDFs and project memory. Image attachments are processed by a vision model.
- **Google Workspace integration** supports Gmail, Calendar, and Sheets operations. Write operations require user approval.

## System architecture

![Conexus container and data-flow diagram showing the browser, custom Node.js server, external providers, and state stores](docs/conexus-data-flow.svg)

The browser connects to a custom Node.js server. Authenticated Next.js routes handle project requests. SSE carries build and run responses, while Socket.IO delivers project events such as canvas updates and active nodes.

MongoDB stores the saved `AgentTree`, execution history, authentication data, and document passages. The server filesystem holds Builder chat and project files, and Pinecone stores document vectors.

See [Architecture and request flows](docs/ARCHITECTURE.md) for the build and save sequence, execution and approval flow, and failure behavior. The [editable diagram source](docs/conexus-data-flow.svg) is versioned with the application.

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
