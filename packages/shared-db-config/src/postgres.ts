import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

// Database client singleton for shared Postgres connection
let db: ReturnType<typeof drizzle> | null = null;
let client: ReturnType<typeof postgres> | null = null;

/**
 * Check if we're in a Next.js build context
 * During build, Next.js may try to statically analyze routes
 */
function isBuildTime(): boolean {
  // Next.js sets NEXT_PHASE during build
  if (process.env.NEXT_PHASE === 'phase-production-build') {
    return true;
  }
  // Also check for common build indicators
  if (process.env.NODE_ENV === 'production' && !process.env.POSTGRES_URL) {
    // If we're in production mode but don't have POSTGRES_URL, likely a build
    return true;
  }
  return false;
}

/**
 * Get shared Postgres database connection
 * Uses connection pooling for efficient resource usage
 */
export function getSharedDatabase() {
  const connectionString = process.env.POSTGRES_URL;

  // If we have a cached db but POSTGRES_URL changed (e.g., from build to runtime), reset it
  if (db && !connectionString && !isBuildTime()) {
    db = null;
    client = null;
  }

  if (!db) {
    if (!connectionString) {
      // During build time, return a no-op database instance instead of throwing
      // This allows Next.js to complete static analysis
      if (isBuildTime()) {
        // Create a minimal no-op drizzle instance for build time
        // Don't cache it - return it directly so it can be garbage collected
        const dummyClient = postgres('postgres://localhost/dummy', {
          max: 0, // Don't actually connect
          idle_timeout: 0,
        });
        return drizzle(dummyClient);
      }
      throw new Error('POSTGRES_URL environment variable is required');
    }

    // Create postgres client with connection pooling
    client = postgres(connectionString, {
      max: 10, // Maximum number of connections in the pool
      idle_timeout: 20, // Close idle connections after 20 seconds
      connect_timeout: 10, // Connection timeout in seconds
    });

    db = drizzle(client);
  }
  return db;
}

/**
 * Close database connection (useful for cleanup in tests or shutdown)
 */
export async function closeDatabase() {
  if (client) {
    await client.end();
    client = null;
    db = null;
  }
}

/**
 * Get raw postgres client (for advanced use cases)
 */
export function getPostgresClient() {
  if (!client) {
    getSharedDatabase(); // Initialize if not already initialized
  }
  return client;
}

