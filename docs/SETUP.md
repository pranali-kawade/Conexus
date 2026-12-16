# Setup

## Google sign-in and tools

Create a Google OAuth web client. Register your application origin and its exact callback URL.

| Environment | Origin | Redirect URI |
| --- | --- | --- |
| Local | `http://localhost:3000` | `http://localhost:3000/api/auth/callback/google` |
| Hosted | `https://your-domain.example` | `https://your-domain.example/api/auth/callback/google` |

Set `BETTER_AUTH_URL` to the matching origin. Enable the Gmail, Google Calendar, and Google Sheets APIs in the OAuth client's Google Cloud project. The app requests Gmail send, Calendar events, and Sheets access alongside Google sign-in. Add demo accounts as test users if the OAuth project is in testing mode. Review the OAuth publishing requirements before sharing the app with a wider audience.

## Environment variables

Copy [the template](../.env.example) to `.env.local` for development. Set deployment values through the host's environment settings. Generate a unique `BETTER_AUTH_SECRET`, for example with `openssl rand -base64 32`. Allow the deployment server to reach MongoDB through your database network settings.

| Feature | Configuration |
| --- | --- |
| Sign-in and projects | `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `MONGODB_URI` |
| Builder and workflows | `LLM_PROVIDER` selects the builder default. Set the key and model for the provider you use. For Fireworks, set `FIREWORKS_API_KEY` and `FIREWORKS_MODEL`. Set `CEREBRAS_API_KEY` if any workflow uses Cerebras. Existing nodes retain their saved provider. |
| Model overrides | `LLM_SMALL_MODEL` and `LLM_LARGE_MODEL` are optional builder model overrides. `CEREBRAS_MODEL` overrides the Cerebras default. |
| Project memory and attachments | `COHERE_API_KEY`, `COHERE_EMBED_MODEL`, `PINECONE_API_KEY`, and `PINECONE_INDEX_NAME`. The existing Pinecone index must match the embedding dimensions. The template's Cohere model uses 1,024 dimensions with cosine similarity. |
| Image analysis | `FIREWORKS_API_KEY` and `LLM_VISION_MODEL` with a vision-capable Fireworks model. |
| Web search | `EXA_API_KEY`. |

## Run a deployed instance

Use a long-running Node.js host that forwards WebSockets and supports streaming responses. Build with `npm ci` followed by `npm run build`, then start with `npm start`. The custom server listens on the host's `PORT` when provided.

Run from the repository root, ship the `skills/` directory with the app, and mount persistent writable storage at `workspace/`. Start with one instance so the Socket.IO rooms and pending Google approvals share the same process.

## Before sharing a live link

Start the app with the custom server as described in the [README](../README.md). Sign in on the deployed URL, create and save a project, run a workflow, and refresh to check that execution history is still present. For a Google write, check that the approval prompt appears and that declining it leaves the destination untouched.
