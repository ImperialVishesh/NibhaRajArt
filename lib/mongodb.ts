import { MongoClient, type Db } from "mongodb";

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
  var _mongoIndexesPromise: Promise<void> | undefined;
}

const DB_NAME = process.env.MONGODB_DB_NAME?.trim() || "nibha_raj_art";

async function ensureIndexes(db: Db): Promise<void> {
  await Promise.all([
    db.collection("paintings").createIndex({ slug: 1 }, { unique: true }),
    db
      .collection("paintings")
      .createIndex({ published: 1, featured: -1, sortOrder: 1, createdAt: -1 }),
    db.collection("paintings").createIndex({ series: 1 }),
    db.collection("inquiries").createIndex({ createdAt: -1 }),
  ]);
}

export async function getMongoClient(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error(
      "MONGODB_URI is not configured. Add it to .env.local to connect MongoDB."
    );
  }

  if (!globalThis._mongoClientPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
    });
    globalThis._mongoClientPromise = client.connect().catch((err) => {
      globalThis._mongoClientPromise = undefined;
      throw err;
    });
  }

  return globalThis._mongoClientPromise;
}

export async function getDatabase(): Promise<Db> {
  const client = await getMongoClient();
  const db = client.db(DB_NAME);

  if (!globalThis._mongoIndexesPromise) {
    globalThis._mongoIndexesPromise = ensureIndexes(db).catch((err) => {
      globalThis._mongoIndexesPromise = undefined;
      console.error("Failed to ensure MongoDB indexes:", err);
    });
  }
  await globalThis._mongoIndexesPromise;

  return db;
}
