import mongoose from 'mongoose';
import { env } from './env';

export type DbConnectionState = 'connected' | 'disconnected' | 'not_configured';

let listenersAttached = false;

/**
 * Connects to MongoDB using the URI from environment variables.
 * Never invents or hardcodes credentials; reports clearly if unconfigured or unreachable.
 */
export async function connectDB(): Promise<boolean> {
  if (!env.MONGODB_URI) {
    console.warn('[DB] MONGODB_URI is not configured. MongoDB connection is unavailable.');
    return false;
  }

  if (!listenersAttached) {
    mongoose.connection.on('error', (err) => {
      console.error('[DB] MongoDB connection error:', err.message);
    });
    mongoose.connection.on('disconnected', () => {
      console.warn('[DB] MongoDB disconnected.');
    });
    listenersAttached = true;
  }

  try {
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 15000,
    });
    console.log('[DB] Connected to MongoDB successfully.');
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error(`[DB] MongoDB connection unavailable: ${message}`);
    return false;
  }
}

/**
 * Cleanly closes the MongoDB connection (useful for CLI scripts and tests).
 */
export async function disconnectDB(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

/**
 * Maps Mongoose readyState to a human-readable connection status for health checks.
 */
export function getDbStatus(): DbConnectionState {
  if (!env.MONGODB_URI) {
    return 'not_configured';
  }
  return mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
}
