import dotenv from 'dotenv';

dotenv.config();

// Namespaced by concern (db / jwt / redis / ...) rather than one flat object.
// The previous flat shape meant anything that needed "just the DB fields" (the
// TypeORM DataSource) had to spread the *entire* config object and manually
// destructure out every non-DB key (jwtSecret, redisHost, corsOrigin, ...) to
// avoid leaking them into DataSourceOptions — a list that silently goes stale
// every time a new top-level field is added anywhere. Namespacing means each
// consumer just takes the slice it owns.
export default {
    port: parseInt(process.env.PORT ?? '3000', 10),
    nodeEnv: process.env.NODE_ENV ?? 'development',
    started: process.env.STARTED ?? 'false',

    db: {
        dialect: process.env.DB_TYPE ?? 'postgres',
        host: process.env.DB_HOST ?? 'localhost',
        port: parseInt(process.env.DB_PORT ?? '5432', 10),
        username: process.env.DB_USERNAME ?? 'postgres',
        password: process.env.DB_PASSWORD ?? 'password',
        database: process.env.DB_DATABASE ?? 'walletpay',
        schema: process.env.DATABASE_SCHEMA ?? 'public',
        // Max connections in the pool. Each app instance opens its own pool, so in a
        // horizontally-scaled deployment this should be sized as
        // (Postgres max_connections) / (number of app instances), with headroom for
        // migrations/one-off scripts.
        poolMax: parseInt(process.env.DB_POOL_MAX ?? '10', 10),
    },

    jwt: {
        secret: process.env.JWT_SECRET ?? 'supersecret',
        refreshSecret: process.env.JWT_REFRESH_SECRET ?? 'refreshsupersecret',
        expiration: process.env.JWT_EXPIRATION ?? '1h',
        refreshExpiration: process.env.JWT_REFRESH_EXPIRATION ?? '7d',
    },

    paystack: {
        secretKey: process.env.PAYSTACK_SECRET_KEY,
    },

    redis: {
        host: process.env.REDIS_HOST ?? 'localhost',
        port: parseInt(process.env.REDIS_PORT ?? '6379', 10),
    },

    // Comma-separated list of allowed origins, e.g. "https://app.example.com,https://admin.example.com".
    // Defaults to '*' for local development.
    cors: {
        origin: process.env.CORS_ORIGIN ?? '*',
    },

    workers: {
        // How many jobs each worker processes concurrently. Bump this (or run more
        // worker processes) to scale background-job throughput independently of the
        // API's request-handling capacity.
        concurrency: parseInt(process.env.WORKER_CONCURRENCY ?? '5', 10),
    },

    rateLimit: {
        windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS ?? String(15 * 60 * 1000), 10),
        max: parseInt(process.env.RATE_LIMIT_MAX ?? '100', 10),
        authMax: parseInt(process.env.AUTH_RATE_LIMIT_MAX ?? '10', 10),
    },
};
