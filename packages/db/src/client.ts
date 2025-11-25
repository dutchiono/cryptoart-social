import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { subscriptionsCache, subscribersCache, airdropLists, listRecipients, airdropHistory, nftCollections, collectionMints, clankerTokens, suchGalleryUsers, curatedGalleries, curatedGalleryNfts, nftMetadataCache, quoteCasts, adminUsers, creatorCoreContracts, creatorCoreTokens, creatorCoreTransfers } from './schema';

// Database client singleton
let db: ReturnType<typeof drizzle> | null = null;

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

export function getDatabase() {
  const connectionString = process.env.POSTGRES_URL;

  // If we have a cached db but POSTGRES_URL changed (e.g., from build to runtime), reset it
  if (db && !connectionString && !isBuildTime()) {
    db = null;
  }

  if (!db) {
    if (!connectionString) {
      // During build time, return a no-op database instance instead of throwing
      // This allows Next.js to complete static analysis
      if (isBuildTime()) {
        // Create a minimal no-op drizzle instance for build time
        // Don't cache it - return it directly so it can be garbage collected
        // The cache layer will check POSTGRES_URL before using it anyway
        const dummyClient = postgres('postgres://localhost/dummy', {
          max: 0, // Don't actually connect
          idle_timeout: 0,
        });
        return drizzle(dummyClient);
      }
      throw new Error('POSTGRES_URL environment variable is required');
    }

    const client = postgres(connectionString);
    db = drizzle(client);
  }
  return db;
}

// Export schema for use in other packages
export {
  subscriptionsCache,
  subscribersCache,
  airdropLists,
  listRecipients,
  airdropHistory,
  nftCollections,
  collectionMints,
  clankerTokens,
  suchGalleryUsers,
  curatedGalleries,
  curatedGalleryNfts,
  nftMetadataCache,
  quoteCasts,
  adminUsers,
  creatorCoreContracts,
  creatorCoreTokens,
  creatorCoreTransfers
} from './schema';
export type { SubscriptionCacheData, SubscriberCacheData } from './schema';
