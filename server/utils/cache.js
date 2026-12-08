import { redis } from "../config/redis.js";

const PUBLIC_FEED_CACHE_KEY = "northstar:feed:public:v2";
const PUBLIC_FEED_TTL_SECONDS = 30;

export async function getCachedPublicFeed() {
    try {
        return await redis.get(PUBLIC_FEED_CACHE_KEY);
    } catch {
        return null;
    }
}

export async function setCachedPublicFeed(payload) {
    try {
        await redis.set(PUBLIC_FEED_CACHE_KEY, payload, {
            ex: PUBLIC_FEED_TTL_SECONDS,
        });
    } catch {
        // Fallback silently if Redis cache write fails
    }
}

export async function invalidatePublicFeedCache() {
    try {
        await redis.del(PUBLIC_FEED_CACHE_KEY);
    } catch {
        // Fallback silently if Redis cache invalidation fails
    }
}
