import fs from 'fs';
import path from 'path';

const envTemplate = `
PORT=3000
NODE_ENV=development
STARTED=false

# Database
DB_TYPE=postgres
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=password
DB_DATABASE=walletpay
DATABASE_SCHEMA=public
DB_POOL_MAX=10

# JWT
JWT_SECRET=supersecret
JWT_REFRESH_SECRET=refreshsupersecret
JWT_EXPIRATION=1h
JWT_REFRESH_EXPIRATION=7d

# Paystack
PAYSTACK_SECRET_KEY=sk_test_xxxx

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# CORS - comma-separated list of allowed origins, or * to allow any origin
CORS_ORIGIN=*

# Background job worker concurrency (jobs processed at once per worker process)
WORKER_CONCURRENCY=5

# Rate limiting (Redis-backed, so this is consistent across horizontally-scaled instances)
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100
AUTH_RATE_LIMIT_MAX=10
`;

const envPath = path.resolve(process.cwd(), '.env');

if (!fs.existsSync(envPath)) {
    fs.writeFileSync(envPath, envTemplate.trim());
    console.log('.env file created successfully.');
} else {
    console.log('.env file already exists.');
}
