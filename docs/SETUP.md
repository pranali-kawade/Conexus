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

Copy `.env.example` to `.env.local` and fill in every value. `BETTER_AUTH_SECRET` can be any long random
string, for example the output of `openssl rand -base64 32`.
