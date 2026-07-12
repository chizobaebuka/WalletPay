import { Queue } from 'bullmq';
import config from '../../config/env';

const connection = {
    host: config.redis.host,
    port: config.redis.port,
};

// Define Queues
export const emailQueue = new Queue('email-queue', { connection });
export const paymentReceiptQueue = new Queue('payment-receipt-queue', { connection });
export const transactionRetryQueue = new Queue('transaction-retry-queue', { connection });
export const lowBalanceQueue = new Queue('low-balance-queue', { connection });

// Generic add to queue function
export const addToQueue = async (queue: Queue, data: any) => {
    await queue.add('job', data, {
        attempts: 3,
        backoff: {
            type: 'exponential',
            delay: 1000,
        },
    });
};
