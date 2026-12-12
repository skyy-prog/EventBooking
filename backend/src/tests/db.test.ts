import os from 'node:os';
import mongoose from 'mongoose';
import { connectDB } from '../config/db';

afterEach(() => {
  jest.restoreAllMocks();
});

it('provides the OS runtime adapter to the MongoDB driver', async () => {
  const uri = 'mongodb://localhost/test';
  const connect = jest.spyOn(mongoose, 'connect').mockResolvedValue(mongoose);

  await connectDB(uri);

  expect(connect).toHaveBeenCalledWith(
    uri,
    expect.objectContaining({ runtimeAdapters: { os } }),
  );
});
