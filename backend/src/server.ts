import { createServer } from 'node:http';
import { app } from './app';
import { connectDB } from './config/db';
import { env } from './config/env';
import { initSocket } from './config/socket';
import { releaseExpiredHolds } from './services/seat.service';

async function start() {
  // Connect first, so we never accept requests without a database.
  await connectDB(env.MONGO_URI);
  console.log('Connected to MongoDB');

  const httpServer = createServer(app);
  initSocket(httpServer);

  // Periodically release expired seat holds and broadcast updates.
  const holdCleanupTimer = setInterval(() => {
    releaseExpiredHolds().catch((err) => {
      console.error('Failed to release expired holds:', err);
    });
  }, 15_000);
  holdCleanupTimer.unref();

  httpServer.listen(env.PORT, (error?: Error) => {
    if (error) throw error;
    console.log(`API + Socket.IO listening on http://localhost:${env.PORT}`);
  });
}

start().catch((error) => {
  console.error('Failed to start:', error);
  process.exit(1);
});
