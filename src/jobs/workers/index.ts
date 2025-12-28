import { Job, Worker } from 'bullmq';
import config from '../../config/env';
import { LoggerService } from '../../services/logger';

const connection = {
    host: config.redisHost,
    port: config.redisPort,
};

export const startWorkers = () => {
    // Email Worker
    new Worker('email-queue', async (job: Job) => {
        LoggerService.info(`Processing email for ${job.data.email}`);
        // Simulate email sending
    }, { connection });

    // Payment Receipt Worker
    new Worker('payment-receipt-queue', async (job: Job) => {
        LoggerService.info(`Processing payment receipt for tx ${job.data.transactionId}`);
    }, { connection });

    // Low Balance Worker
    new Worker('low-balance-queue', async (job: Job) => {
        LoggerService.info(`Low balance alert for user ${job.data.userId}`);
    }, { connection });

    LoggerService.info('Background workers started.');
};
