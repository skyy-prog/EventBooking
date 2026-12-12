import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { connectDB, disconnectDB } from '../../config/db';

let replSet: MongoMemoryReplSet;

// A temporary one-node replica set: a real MongoDB that supports transactions.
export async function startTestDB() {
  replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  });
  await connectDB(replSet.getUri());
  // Wait until every index exists, otherwise duplicate checks could be missed.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}

export async function clearTestDB() {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

export async function stopTestDB() {
  await disconnectDB();
  await replSet?.stop();
}
