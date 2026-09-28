# Blockers

Things Claude Code could not do or check itself. The code is written for all of them; these steps are
needed before the feature works.

1. **Google OAuth client (T2.2).** Create the OAuth client in Google Cloud Console and put
   `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` in `.env.local`. Steps: `docs/SETUP.md` section 1.
2. **`.env.local` variable names.** Claude Code was not allowed to open `.env.local`, so it could not check
   that your variable names match `.env.example`. Compare the two files by eye (names only) before
   running the app.
