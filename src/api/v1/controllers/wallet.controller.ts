import { WalletService } from '@/services/wallet/wallet.service';
import { PaystackService } from '@/services/payment/paystack.service';
import { ApiResponse } from '@/shared/utils/api-response';
import { asyncHandler } from '@/shared/utils/async-handler';
import { addToQueue, emailQueue } from '@/jobs/queues';
import { WebSocketService } from '@/services/websocket/websocket.service';
import { Helper } from '@/shared/utils';
import { IRequest, IResponse } from '@/interfaces';

export class WalletController {
    static initializeFunding = asyncHandler(async (req: IRequest, res: IResponse) => {
        const { amount } = req.body;
        const data = await PaystackService.initializeTransaction(req.user.email, amount);
        return ApiResponse.success(res, 'Payment initialized', data);
    });

    static verifyFunding = asyncHandler(async (req: IRequest, res: IResponse) => {
        const { reference } = req.query;

        const verificationData = await PaystackService.verifyTransaction(reference as string);

        if (verificationData.status !== 'success') {
            return ApiResponse.error(res, 'Payment not successful', verificationData.status);
        }

        // Paystack references aren't tied to a user in our DB, so without this check
        // any authenticated user could replay someone else's reference (e.g. observed
        // in a webhook/network log) and credit their own wallet with a payment they
        // never made. Confirm the paying customer's email matches the caller first.
        const paidEmail = verificationData.customer?.email?.toLowerCase();
        if (!paidEmail || paidEmail !== req.user.email?.toLowerCase()) {
            return ApiResponse.error(res, 'This payment reference does not belong to your account', null, 403);
        }

        const amount = Helper.roundMoney(verificationData.amount / 100);
        const result = await WalletService.fundWallet(req.user.id, amount, reference as string);

        if (result.success) {
            const wallet = result.data;
            WebSocketService.emitToUser(req.user.id, 'wallet-updated', { balance: wallet.balance });
            await addToQueue(emailQueue, { email: req.user.email, message: `Your wallet has been funded with ${amount}` });
        }

        return ApiResponse.fromResult(res, result);
    });

    static transfer = asyncHandler(async (req: IRequest, res: IResponse) => {
        const { toUserId, amount, reference } = req.body;
        const result = await WalletService.transfer(req.user.id, toUserId, amount, reference);

        if (result.success) {
            const { senderWallet, receiverWallet } = result.data;
            WebSocketService.emitToUser(req.user.id, 'wallet-updated', { balance: senderWallet.balance });
            WebSocketService.emitToUser(toUserId, 'wallet-updated', { balance: receiverWallet.balance });
        }

        return ApiResponse.fromResult(res, result);
    });
}
