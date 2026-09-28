# Setup

Manual steps we do ourselves (Claude Code cannot do these).

## 1. Google Cloud Console — OAuth client (T2.2)

1. Go to https://console.cloud.google.com/ and create (or pick) a project for Conexus.
2. **APIs & Services → OAuth consent screen**
   - User type: **External**.
   - Fill in app name ("Conexus"), support email and developer email.
   - Scopes: add `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile`.
   - Test users: add the Google accounts of all three team members (the app stays in "Testing" mode).
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**
   - Application type: **Web application**.
   - Authorized JavaScript origins: `http://localhost:3000`
   - Authorized redirect URIs: `http://localhost:3000/api/auth/callback/google`
   - The port must match `BETTER_AUTH_URL` in `.env.local`. If you run on another port, change both.
4. Copy the **Client ID** and **Client secret** into `.env.local`:
   ```
   GOOGLE_CLIENT_ID=...
   GOOGLE_CLIENT_SECRET=...
   ```

## 2. Environment variables

All secrets live in `.env.local` (we create and fill it ourselves; the repo has no other env file).
The code reads these names through `process.env`. Check that `.env.local` uses exactly these names:

| Variable | Used by | Notes |
|---|---|---|
| `BETTER_AUTH_SECRET` | T2.1 | Any long random string, e.g. `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | T2.1 | `http://localhost:3000` |
| `GOOGLE_CLIENT_ID` | T2.1 | From section 1 |
| `GOOGLE_CLIENT_SECRET` | T2.1 | From section 1 |
| `MONGODB_URI` | T2.1, T2.3 | MongoDB connection string |
| `FIREWORKS_API_KEY` | T4.1 | Read by `@langchain/fireworks` |
| `CEREBRAS_API_KEY` | T4.1 | Read by `@langchain/cerebras` |
| `LLM_PROVIDER` | T4.1 | `fireworks` or `cerebras`: which one hosts the two models below (default `fireworks`) |
| `LLM_SMALL_MODEL` | T4.1 | Cheap model: memoryAgent, summaries, compression |
| `LLM_LARGE_MODEL` | T4.1 | Larger model: agentBuilder only |
| `FIREWORKS_MODEL` | T4.1 | Default Fireworks model for AgentTree nodes that don't name one |
| `CEREBRAS_MODEL` | T4.1 | Default Cerebras model for AgentTree nodes that don't name one |
| `PINECONE_API_KEY` | T6.1 | Pinecone key |
| `PINECONE_INDEX` | T6.1 | Name of the existing index (dimension 1024, metric cosine) |
| `COHERE_API_KEY` | T6.1 | Cohere key |
| `COHERE_EMBED_MODEL` | T6.1 | Must be `embed-english-v3.0` (1024 dimensions, matches the index) |
