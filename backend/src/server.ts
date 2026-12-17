import { app } from './app';
import { env } from './config/env';
import { connectDB } from './config/db';

async function startServer(): Promise<void> {
  await connectDB();

  app.listen(env.PORT, () => {
    console.log(`[Server] Running in ${env.NODE_ENV} mode on http://localhost:${env.PORT}`);
    console.log(`[Server] Health check: http://localhost:${env.PORT}/api/v1/health`);
  });
}

void startServer();
