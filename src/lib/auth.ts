import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import mongoose from "mongoose";

if (!process.env.MONGODB_URI) {
  throw new Error("MONGODB_URI is not set in .env.local");
}

// Better Auth talks to MongoDB with the official driver. Mongoose already ships that driver
// (as `mongoose.mongo`), so we reuse it instead of installing `mongodb` separately.
// The client connects lazily on the first query.
const client = new mongoose.mongo.MongoClient(process.env.MONGODB_URI);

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
    },
  },
});
