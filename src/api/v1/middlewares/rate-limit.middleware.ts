import rateLimit from 'express-rate-limit';
import { RedisStore, type RedisReply } from 'rate-limit-redis';
import Redis from 'ioredis';
import config from '@/config/env';

// A plain in-memory rate-limit store (express-rate-limit's default) counts
// hits per process. Behind a load balancer with more than one app instance,
// each instance would enforce the limit independently, so the *effective*
// limit for a client becomes (configured max) x (instance count) — the more
// you scale out, the less the limit protects anything. Backing the store with
// Redis (already a hard dependency of this app for BullMQ) makes the count
// shared and correct regardless of how many instances are running.
const redisClient = new Redis({
    host: config.redis.host,
    port: config.redis.port,
    // required by rate-limit-redis / bullmq-style blocking command usage patterns
    maxRetriesPerRequest: null,
});

const buildLimiter = (windowMs: number, max: number) =>
    rateLimit({
        windowMs,
        max,
        standardHeaders: true,
        legacyHeaders: false,
        store: new RedisStore({
            sendCommand: (command: string, ...args: string[]) =>
                redisClient.call(command, ...args) as Promise<RedisReply>,
        }),
    });

// General API traffic.
export const apiLimiter = buildLimiter(config.rateLimit.windowMs, config.rateLimit.max);

// Auth endpoints (especially login) are the most common brute-force target,
// so they get a much tighter limit than general API traffic rather than
// sharing the same generous budget as read-only routes.
export const authLimiter = buildLimiter(config.rateLimit.windowMs, config.rateLimit.authMax);
