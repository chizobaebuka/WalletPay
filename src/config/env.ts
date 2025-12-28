import dotenv from 'dotenv';

dotenv.config();

export default {
    PORT: process.env.PORT ?? 3000,
    NODE_ENV: process.env.NODE_ENV ?? 'development',
    STARTED: process.env.STARTED ?? 'false',
    dialect: process.env.DB_TYPE ?? 'postgres',
    host: process.env.DB_HOST ?? 'localhost',
    port: parseInt(process.env.DB_PORT ?? '5432', 10),
    username: process.env.DB_USERNAME ?? 'postgres',
    password: process.env.DB_PASSWORD ?? 'password',
    database: process.env.DB_DATABASE ?? 'walletpay',
    DATABASE_SCHEMA: process.env.DATABASE_SCHEMA ?? 'public',

    jwtSecret: process.env.JWT_SECRET ?? 'supersecret',
    jwtRefreshSecret: process.env.JWT_REFRESH_SECRET ?? 'refreshsupersecret',
    jwtExpiration: process.env.JWT_EXPIRATION ?? '1h',
    jwtRefreshExpiration: process.env.JWT_REFRESH_EXPIRATION ?? '7d',

    paystackSecretKey: process.env.PAYSTACK_SECRET_KEY,

    redisHost: process.env.REDIS_HOST ?? 'localhost',
    redisPort: parseInt(process.env.REDIS_PORT ?? '6379', 10),
};
