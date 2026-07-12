import { Job, Worker } from 'bullmq';
import config from '../../config/env';
import { LoggerService } from '../../services/logger';

const connection = {
    host: config.redis.host,
    port: config.redis.port,
};

// How many jobs a single worker instance processes concurrently. Raise
// WORKER_CONCURRENCY to give each worker more throughput, or run
// startWorkers() in multiple processes (BullMQ workers on the same queue name
// share work via Redis, so this scales horizontally too) — whichever is more
// appropriate for the job type (CPU-bound vs I/O-bound).
const concurrency = config.workers.concurrency;

export const startWorkers = () => {
    // Email Worker
    new Worker('email-queue', async (job: Job) => {
        LoggerService.info(`Processing email for ${job.data.email}`);
        // Simulate email sending
    }, { connection, concurrency });

    // Payment Receipt Worker
    new Worker('payment-receipt-queue', async (job: Job) => {
        LoggerService.info(`Processing payment receipt for tx ${job.data.transactionId}`);
    }, { connection, concurrency });

    // Low Balance Worker
    new Worker('low-balance-queue', async (job: Job) => {
        LoggerService.info(`Low balance alert for user ${job.data.userId}`);
    }, { connection, concurrency });

    LoggerService.info(`Background workers started (concurrency=${concurrency}).`);
};
