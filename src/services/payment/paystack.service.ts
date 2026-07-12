import axios from 'axios';
import config from '../../config/env';
import { LoggerService } from '../logger';
import { Helper } from '../../shared/utils';

export class PaystackService {
    private static readonly BASE_URL = 'https://api.paystack.co';

    static async initializeTransaction(email: string, amount: number) {
        try {
            const response = await axios.post(
                `${this.BASE_URL}/transaction/initialize`,
                {
                    email,
                    // Paystack expects amount in kobo, as an integer. Naive `amount * 100`
                    // floating-point math (e.g. 19.99 * 100 === 1998.9999999999998) can
                    // produce a non-integer that Paystack's API will reject outright.
                    amount: Math.round(Helper.roundMoney(amount) * 100),
                },
                {
                    headers: {
                        Authorization: `Bearer ${config.paystack.secretKey}`,
                        'Content-Type': 'application/json',
                    },
                }
            );
            return response.data.data;
        } catch (error: any) {
            LoggerService.error('Paystack initialization failed', error.response?.data || error.message);
            throw new Error('Payment initialization failed');
        }
    }

    static async verifyTransaction(reference: string) {
        try {
            const response = await axios.get(
                `${this.BASE_URL}/transaction/verify/${reference}`,
                {
                    headers: {
                        Authorization: `Bearer ${config.paystack.secretKey}`,
                    },
                }
            );
            return response.data.data;
        } catch (error: any) {
            LoggerService.error('Paystack verification failed', error.response?.data || error.message);
            throw new Error('Payment verification failed');
        }
    }
}
