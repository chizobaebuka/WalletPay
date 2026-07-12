import { EntityManager } from 'typeorm';
import { Wallet } from '@/database/models/Wallet';
import { Transaction, TransactionType, TransactionStatus } from '@/database/models/Transaction';
import typeorm from '@/config/database';
import { IServiceResponse } from '@/interfaces';
import { Helper } from '@/shared/utils';

export class WalletService {
    // --- Shared primitives -------------------------------------------------
    // Every wallet mutation (funding, P2P transfer, order payment) needs the
    // same three things: lock the wallet row, check whether this reference was
    // already applied, then move money and record a transaction. Centralizing
    // them here means every caller gets the same locking and idempotency
    // guarantees for free instead of re-implementing (and potentially getting
    // wrong) balance math and lock acquisition at each call site.

    private static async lockWallet(manager: EntityManager, userId: string): Promise<Wallet> {
        const wallet = await manager.findOne(Wallet, { where: { user_id: userId }, lock: { mode: 'pessimistic_write' } });
        if (!wallet) throw new Error('Wallet not found');
        return wallet;
    }

    private static async findSuccessfulTransaction(manager: EntityManager, reference: string): Promise<Transaction | null> {
        return manager.findOne(Transaction, { where: { reference, status: TransactionStatus.SUCCESS } });
    }

    private static async applyCredit(manager: EntityManager, wallet: Wallet, amount: number, reference: string, narration: string): Promise<void> {
        wallet.balance = Helper.roundMoney(wallet.balance + amount);
        wallet.ledger_balance = Helper.roundMoney(wallet.ledger_balance + amount);
        await manager.save(wallet);

        const transaction = manager.create(Transaction, {
            wallet_id: wallet.id,
            amount,
            type: TransactionType.CREDIT,
            status: TransactionStatus.SUCCESS,
            reference,
            narration,
        });
        await manager.save(transaction);
    }

    private static async applyDebit(manager: EntityManager, wallet: Wallet, amount: number, reference: string, narration: string): Promise<void> {
        if (wallet.balance < amount) throw new Error('Insufficient balance');

        wallet.balance = Helper.roundMoney(wallet.balance - amount);
        wallet.ledger_balance = Helper.roundMoney(wallet.ledger_balance - amount);
        await manager.save(wallet);

        const transaction = manager.create(Transaction, {
            wallet_id: wallet.id,
            amount,
            type: TransactionType.DEBIT,
            status: TransactionStatus.SUCCESS,
            reference,
            narration,
        });
        await manager.save(transaction);
    }

    private static async runInTransaction<T>(manager: EntityManager | undefined, run: (manager: EntityManager) => Promise<T>): Promise<T> {
        return manager ? run(manager) : typeorm.transaction(run);
    }

    // --- Public API ----------------------------------------------------------
    // Accepts an optional EntityManager so callers (e.g. OrderService) can fold
    // the wallet mutation into their own DB transaction and stay atomic with it.

    static async fundWallet(userId: string, amount: number, reference: string, manager?: EntityManager): Promise<IServiceResponse> {
        if (!(amount > 0)) return { success: false, message: 'Amount must be greater than zero', statusCode: 400 };

        try {
            const result = await this.runInTransaction(manager, async (manager) => {
                const wallet = await this.lockWallet(manager, userId);

                const existingTx = await this.findSuccessfulTransaction(manager, reference);
                if (existingTx) return wallet;

                await this.applyCredit(manager, wallet, amount, reference, 'Wallet funding via Paystack');
                return wallet;
            });

            return { success: true, message: 'Wallet funded successfully', data: result };
        } catch (error: any) {
            return { success: false, message: error.message, statusCode: 400 };
        }
    }

    // Debits a single wallet for a given reference/narration. Used directly by
    // WalletController for admin-style debits in the future, and by
    // OrderService to pay for an order from within its own order transaction.
    static async debitWallet(userId: string, amount: number, reference: string, narration: string, manager?: EntityManager): Promise<IServiceResponse> {
        if (!(amount > 0)) return { success: false, message: 'Amount must be greater than zero', statusCode: 400 };

        try {
            const result = await this.runInTransaction(manager, async (manager) => {
                const wallet = await this.lockWallet(manager, userId);

                const existingTx = await this.findSuccessfulTransaction(manager, reference);
                if (existingTx) return wallet;

                await this.applyDebit(manager, wallet, amount, reference, narration);
                return wallet;
            });

            return { success: true, message: 'Wallet debited successfully', data: result };
        } catch (error: any) {
            return { success: false, message: error.message, statusCode: 400 };
        }
    }

    static async transfer(fromUserId: string, toUserId: string, amount: number, reference: string, manager?: EntityManager): Promise<IServiceResponse> {
        if (!(amount > 0)) return { success: false, message: 'Amount must be greater than zero', statusCode: 400 };
        if (fromUserId === toUserId) return { success: false, message: 'Cannot transfer to your own wallet', statusCode: 400 };

        try {
            const result = await this.runInTransaction(manager, async (manager) => {
                // Lock both wallets in a deterministic order (regardless of who is
                // sender/receiver) so two concurrent transfers in opposite directions
                // (A->B and B->A) can't deadlock waiting on each other's row lock.
                const [firstUserId, secondUserId] = [fromUserId, toUserId].sort();
                const firstWallet = await this.lockWallet(manager, firstUserId);
                const secondWallet = await this.lockWallet(manager, secondUserId);

                const senderWallet = firstUserId === fromUserId ? firstWallet : secondWallet;
                const receiverWallet = firstUserId === fromUserId ? secondWallet : firstWallet;

                // Idempotent: a client retrying the same reference (e.g. after a
                // timeout) gets the wallets as they stand rather than a double-transfer.
                const existingTx = await this.findSuccessfulTransaction(manager, `${reference}-DEBIT`);
                if (existingTx) return { senderWallet, receiverWallet };

                await this.applyDebit(manager, senderWallet, amount, `${reference}-DEBIT`, `Transfer to ${toUserId}`);
                await this.applyCredit(manager, receiverWallet, amount, `${reference}-CREDIT`, `Transfer from ${fromUserId}`);

                return { senderWallet, receiverWallet };
            });

            return { success: true, message: 'Transfer successful', data: result };
        } catch (error: any) {
            return { success: false, message: error.message, statusCode: 400 };
        }
    }
}
