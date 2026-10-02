import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import mongoose from "mongoose";

if (!process.env.MONGODB_URI) {
  throw new Error("MONGODB_URI is not set in .env.local");
}

// Better Auth talks to MongoDB with the official driver. Mongoose already ships that driver
// (as `mongoose.mongo`), so we reuse it instead of installing `mongodb` separately.
// The client connects lazily on the first query (and retries on the next query if that fails).
// Give up after 5 s instead of the default 30 s, so an unreachable database doesn't freeze pages.
const client = new mongoose.mongo.MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });

// The signed-in session for a page, or null. If the session can't be checked (e.g. the database is
// unreachable) we log the reason and treat the visitor as signed out instead of crashing the page.
export async function getSessionSafely(requestHeaders: Headers) {
  try {
    return await auth.api.getSession({ headers: requestHeaders });
  } catch (error) {
    console.error("[auth] could not check the session:", error);
    return null;
  }
}

export const auth = betterAuth({
  database: mongodbAdapter(client.db()),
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
