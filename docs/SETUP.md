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

### 1b. Gmail, Calendar and Sheets access (T11.1)

The agents send email, create calendar events and write to Google Sheets as the signed-in user.

1. **APIs & Services → Library**: enable **Gmail API**, **Google Calendar API** and **Google Sheets API**.
2. **OAuth consent screen → Scopes → Add or remove scopes**: add these three (on top of the basic ones):
   - `https://www.googleapis.com/auth/gmail.send`
   - `https://www.googleapis.com/auth/calendar.events`
   - `https://www.googleapis.com/auth/spreadsheets`
   These are "sensitive"/"restricted" scopes. In **Testing** mode that's fine for the test users you added;
   Google shows an "unverified app" warning at login, click *Continue*.
3. **Every user must sign out and sign in again** after this change. Only then does Google issue a refresh
   token that includes the new scopes (Better Auth stores it in the `account` collection). Until then the
   Google tools answer "Google access expired — ask the user to sign in again."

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
| `LLM_PROVIDER` | T4.1 | Optional. `fireworks` or `cerebras` (default `cerebras`) |
| `LLM_SMALL_MODEL` | T4.1 | Optional. Cheap model (default: Cerebras `gpt-oss-120b`) |
| `LLM_LARGE_MODEL` | T4.1 | Optional. agentBuilder model (default: Cerebras `gpt-oss-120b`) |
| `FIREWORKS_MODEL` | T4.1 | Default Fireworks model for AgentTree nodes that don't name one |
| `CEREBRAS_MODEL` | T4.1 | Default Cerebras model for AgentTree nodes that don't name one |
| `PINECONE_API_KEY` | T6.1 | Pinecone key |
| `PINECONE_INDEX_NAME` | T6.1 | Name of the existing index (dimension 1024, metric cosine) |
| `COHERE_API_KEY` | T6.1 | Cohere key |
| `COHERE_EMBED_MODEL` | T6.1 | Must be `embed-english-v3.0` (1024 dimensions, matches the index) |
| `EXA_API_KEY` | T11.5 | Exa web search key |
| `LLM_VISION_MODEL` | T11.7 | A vision-capable **Fireworks** model id (read_image always uses Fireworks) |

## 3. MongoDB Atlas network access

Atlas only accepts connections from IP addresses on its allow list. From any other address the connection
fails with `MongoServerSelectionError ... tlsv1 alert internal error ... SSL alert number 80` after ~30 s
(and Google sign-in returns 500). Fix: Atlas → your project → **Security → Network Access → Add IP Address**
→ **Add Current IP Address** (or `0.0.0.0/0` for a demo on changing networks), wait until it says Active,
then restart `npm run dev`. Your IP changes when you switch Wi-Fi/hotspot, so add the new one each time.
