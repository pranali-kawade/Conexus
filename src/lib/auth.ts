import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import type { Db } from "mongodb";
import { connectDB } from "@/lib/db";

const authByDatabase = new WeakMap<Db, ReturnType<typeof createAuth>>();

export async function getAuth() {
  const mongoose = await connectDB();
  const db = mongoose.connection.db;
  if (!db) throw new Error("Database is not connected");

  let auth = authByDatabase.get(db);
  if (!auth) {
    auth = createAuth(db);
    authByDatabase.set(db, auth);
  }
  return auth;
}

// The signed-in session for a page, or null. If the session can't be checked (e.g. the database is
// unreachable) we log the reason and treat the visitor as signed out instead of crashing the page.
export async function getSessionSafely(requestHeaders: Headers) {
  try {
    return await (await getAuth()).api.getSession({ headers: requestHeaders });
  } catch (error) {
    console.error("[auth] could not check the session:", error);
    return null;
  }
}

function createAuth(db: Db) {
  return betterAuth({
    database: mongodbAdapter(db),
    socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID as string,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
        // Ask Google for a refresh token (stored in the `account` collection) so the agents can call
        // Gmail/Sheets/Calendar later without the user being online. `consent` makes Google return it
        // on every login, not only the first one.
        accessType: "offline",
        prompt: "consent",
        // Extra Google APIs the agents use (added to the default openid/email/profile scopes).
        // Changing this list means every user must sign out and sign in again (see docs/SETUP.md).
        scope: [
          "https://www.googleapis.com/auth/gmail.send",
          "https://www.googleapis.com/auth/calendar.events",
          "https://www.googleapis.com/auth/spreadsheets",
        ],
      },
    },
  });
}
