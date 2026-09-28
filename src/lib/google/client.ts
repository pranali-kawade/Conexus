import type { RunnableConfig } from "@langchain/core/runnables";
import { google } from "googleapis";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";

// Builds a Google OAuth2 client for a user from the refresh token Better Auth stored at login
// (collection "account", provider "google"). googleapis uses the refresh token to get fresh access tokens.
export async function getGoogleClient(userId: string) {
  if (!mongoose.isValidObjectId(userId)) throw new Error("Invalid user id");
  await connectDB();
  const db = mongoose.connection.db;
  if (!db) throw new Error("Database is not connected");

  // Better Auth's MongoDB adapter stores references like userId as ObjectIds.
  const account = await db
    .collection("account")
    .findOne({ providerId: "google", userId: new mongoose.Types.ObjectId(userId) });
  const refreshToken: unknown = account?.refreshToken;
  if (typeof refreshToken !== "string" || !refreshToken) {
    throw new Error("No Google refresh token for this user. Sign out and sign in with Google again.");
  }

  const client = new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET);
  client.setCredentials({ refresh_token: refreshToken });
  return client;
}

// Google tools get the signed-in user from the run config: { configurable: { userId } }.
export function getUserId(config: RunnableConfig): string {
  const userId: unknown = config.configurable?.userId;
  if (typeof userId !== "string") throw new Error("userId is missing from the agent run config");
  return userId;
}
