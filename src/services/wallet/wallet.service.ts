import { Wallet } from '@/database/models/Wallet';
import { Transaction, TransactionType, TransactionStatus } from '@/database/models/Transaction';
import typeorm from '@/config/database';
import { IServiceResponse } from '@/interfaces';

export class WalletService {
    static async fundWallet(userId: string, amount: number, reference: string): Promise<IServiceResponse> {
        try {
            const result = await typeorm.transaction(async (manager) => {
                const wallet = await manager.findOne(Wallet, { where: { user_id: userId }, lock: { mode: 'pessimistic_write' } });
                if (!wallet) throw new Error('Wallet not found');

                const existingTx = await manager.findOne(Transaction, { where: { reference } });
                if (existingTx && existingTx.status === TransactionStatus.SUCCESS) {
                    return wallet;
                }

                wallet.balance = Number(wallet.balance) + amount;
                wallet.ledger_balance = Number(wallet.ledger_balance) + amount;
                await manager.save(wallet);

                const transaction = manager.create(Transaction, {
                    wallet_id: wallet.id,
                    amount,
                    type: TransactionType.CREDIT,
                    status: TransactionStatus.SUCCESS,
                    reference,
                    narration: 'Wallet funding via Paystack',
                });
                await manager.save(transaction);

                return wallet;
            });

            return { success: true, message: 'Wallet funded successfully', data: result };
        } catch (error: any) {
            return { success: false, message: error.message, statusCode: 400 };
        }
    }

    static async transfer(fromUserId: string, toUserId: string, amount: number, reference: string): Promise<IServiceResponse> {
        try {
            const result = await typeorm.transaction(async (manager) => {
                const senderWallet = await manager.findOne(Wallet, { where: { user_id: fromUserId }, lock: { mode: 'pessimistic_write' } });
                const receiverWallet = await manager.findOne(Wallet, { where: { user_id: toUserId }, lock: { mode: 'pessimistic_write' } });

                if (!senderWallet || !receiverWallet) throw new Error('One or both wallets not found');
                if (senderWallet.balance < amount) throw new Error('Insufficient balance');

                senderWallet.balance = Number(senderWallet.balance) - amount;
                senderWallet.ledger_balance = Number(senderWallet.ledger_balance) - amount;
                await manager.save(senderWallet);

                receiverWallet.balance = Number(receiverWallet.balance) + amount;
                receiverWallet.ledger_balance = Number(receiverWallet.ledger_balance) + amount;
                await manager.save(receiverWallet);

                const debitTx = manager.create(Transaction, {
                    wallet_id: senderWallet.id,
                    amount,
                    type: TransactionType.DEBIT,
                    status: TransactionStatus.SUCCESS,
                    reference: `${reference}-DEBIT`,
                    narration: `Transfer to ${toUserId}`,
                });

                const creditTx = manager.create(Transaction, {
                    wallet_id: receiverWallet.id,
                    amount,
                    type: TransactionType.CREDIT,
                    status: TransactionStatus.SUCCESS,
                    reference: `${reference}-CREDIT`,
                    narration: `Transfer from ${fromUserId}`,
                });

                await manager.save([debitTx, creditTx]);

                return { senderWallet, receiverWallet };
            });

            return { success: true, message: 'Transfer successful', data: result };
        } catch (error: any) {
            return { success: false, message: error.message, statusCode: 400 };
        }
    }
}
