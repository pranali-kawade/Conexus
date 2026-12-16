import mongoose from "mongoose";

type MongooseCache = { promise: Promise<typeof mongoose> | null };

// Next.js re-runs modules on every hot reload in dev. Keeping the connection promise on `globalThis`
// means we reuse the same connection instead of opening a new one each time.
const globalWithMongoose = globalThis as typeof globalThis & { mongooseCache?: MongooseCache };
const cache: MongooseCache = globalWithMongoose.mongooseCache ?? { promise: null };
globalWithMongoose.mongooseCache = cache;

export async function connectDB(): Promise<typeof mongoose> {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not set in .env.local");
  }

  if (mongoose.connection.readyState === 1) return mongoose;

  if (!cache.promise) {
    // Give up after 5 s instead of the default 30 s when the database can't be reached.
    cache.promise = mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 }).then((conn) => {
      console.log("[db] MongoDB connected");
      return conn;
    });
  }

  const attempt = cache.promise;
  try {
    return await attempt;
  } catch (error) {
    throw new Error(`Could not connect to MongoDB: ${(error as Error).message}`);
  } finally {
    if (cache.promise === attempt) cache.promise = null;
  }
}
