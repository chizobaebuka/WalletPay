import axios from 'axios';
import config from '../../config/env';
import { LoggerService } from '../logger';

export class PaystackService {
    private static readonly BASE_URL = 'https://api.paystack.co';

    static async initializeTransaction(email: string, amount: number) {
        try {
            const response = await axios.post(
                `${this.BASE_URL}/transaction/initialize`,
                {
                    email,
                    amount: amount * 100, // Paystack expects amount in kobo
                },
                {
                    headers: {
                        Authorization: `Bearer ${config.paystackSecretKey}`,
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
                        Authorization: `Bearer ${config.paystackSecretKey}`,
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
