// tests/helpers/db.ts
import os from "os";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

let mongo: MongoMemoryServer;

export async function startTestDb() {
  mongo = await MongoMemoryServer.create();
  // Workaround: In Jest scheitert der dynamische Import von "os" im MongoDB-Treiber.
  // Wir übergeben das Modul selbst. Nur in Tests nötig. Siehe FYP tests/e2e/helpers/db.ts
  await mongoose.connect(mongo.getUri(), { runtimeAdapters: { os } });
}

export async function clearTestDb() {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

export async function stopTestDb() {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
}
