import os from 'node:os';
import mongoose from 'mongoose';

export async function connectDB(uri: string) {
  // Give up after 5 seconds instead of the default 30 if MongoDB isn't running.
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
    runtimeAdapters: { os },
  });
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
