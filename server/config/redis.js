import session from "express-session";
import { Redis } from "@upstash/redis";

export const redis = Redis.fromEnv();

export class UpstashSessionStore extends session.Store {
    async get(sid, callback) {
        try {
            const stored = await redis.get(`react-auth:session:${sid}`);
            if (!stored) return callback(null, null);

            const expires = stored.cookie?.expires
                ? new Date(stored.cookie.expires).getTime()
                : null;

            if (expires && expires <= Date.now()) {
                await redis.del(`react-auth:session:${sid}`);
                return callback(null, null);
            }

            callback(null, stored);
        } catch (error) {
            callback(error);
        }
    }

    async set(sid, sessionData, callback) {
        try {
            const expires = sessionData.cookie?.expires
                ? new Date(sessionData.cookie.expires).getTime()
                : Date.now() + (sessionData.cookie?.maxAge ?? 86_400_000);
            const ttlSeconds = Math.ceil((expires - Date.now()) / 1000);

            if (ttlSeconds <= 0) {
                await redis.del(`react-auth:session:${sid}`);
            } else {
                await redis.set(
                    `react-auth:session:${sid}`,
                    sessionData,
                    { ex: ttlSeconds },
                );
            }

            callback?.(null);
        } catch (error) {
            callback?.(error);
        }
    }

    async destroy(sid, callback) {
        try {
            await redis.del(`react-auth:session:${sid}`);
            callback?.(null);
        } catch (error) {
            callback?.(error);
        }
    }

    async touch(sid, sessionData, callback) {
        await this.set(sid, sessionData, callback);
    }
}
