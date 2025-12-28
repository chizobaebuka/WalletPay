import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import { WalletService } from '@/services/wallet/wallet.service';
import { PaystackService } from '@/services/payment/paystack.service';
import { ApiResponse } from '@/shared/utils/api-response';
import { addToQueue, emailQueue } from '@/jobs/queues';
import { WebSocketService } from '@/services/websocket/websocket.service';
import { IRequest, IResponse } from '@/interfaces';

export class WalletController {
    static async initializeFunding(req: IRequest, res: IResponse) {
        try {
            const { amount } = req.body;
            const data = await PaystackService.initializeTransaction(req.user.email, amount);
            return ApiResponse.success(res, 'Payment initialized', data);
        } catch (error: any) {
            return ApiResponse.error(res, error.message);
        }
    }

    static async verifyFunding(req: IRequest, res: IResponse) {
        try {
            const { reference } = req.query;
            if (!reference) throw new Error('Reference is required');

            const verificationData = await PaystackService.verifyTransaction(reference as string);

            if (verificationData.status === 'success') {
                const amount = verificationData.amount / 100;
                const result = await WalletService.fundWallet(req.user.id, amount, reference as string);

                if (result.success) {
                    const wallet = result.data;
                    WebSocketService.emitToUser(req.user.id, 'wallet-updated', { balance: wallet.balance });
                    await addToQueue(emailQueue, { email: req.user.email, message: `Your wallet has been funded with ${amount}` });

                    return ApiResponse.success(res, 'Wallet funded successfully', wallet);
                }
                return ApiResponse.error(res, result.message, result.error, result.statusCode);
            }

            return ApiResponse.error(res, 'Payment not successful', verificationData.status);
        } catch (error: any) {
            return ApiResponse.error(res, error.message);
        }
    }

    static async transfer(req: IRequest, res: IResponse) {
        try {
            const { toUserId, amount, reference } = req.body;
            const result = await WalletService.transfer(req.user.id, toUserId, amount, reference);

            if (result.success) {
                const { senderWallet, receiverWallet } = result.data;
                WebSocketService.emitToUser(req.user.id, 'wallet-updated', { balance: senderWallet.balance });
                WebSocketService.emitToUser(toUserId, 'wallet-updated', { balance: receiverWallet.balance });

                return ApiResponse.success(res, 'Transfer successful', result.data);
            }
            return ApiResponse.error(res, result.message, result.error, result.statusCode);
        } catch (error: any) {
            return ApiResponse.error(res, error.message);
        }
    }
}
