import { Order, OrderStatus } from '@/database/models/Order';
import { OrderItem } from '@/database/models/OrderItem';
import { Product } from '@/database/models/Product';
import { WalletService } from '@/services/wallet/wallet.service';
import typeorm from '@/config/database';
import { IServiceResponse } from '@/interfaces';
import { Helper } from '@/shared/utils';

export class OrderService {
    static async createOrder(userId: string, items: { productId: string, quantity: number }[], idempotencyKey: string): Promise<IServiceResponse> {
        try {
            const result = await typeorm.transaction(async (manager) => {
                const existingOrder = await manager.findOne(Order, { where: { idempotency_key: idempotencyKey } });
                if (existingOrder) return existingOrder;

                let totalAmount = 0;
                const orderItems: OrderItem[] = [];

                for (const item of items) {
                    // Lock each product row for the duration of the transaction so two
                    // concurrent orders for the last unit of stock can't both read the
                    // same stock_quantity, both pass the check, and oversell it.
                    const product = await manager.findOne(Product, { where: { id: item.productId }, lock: { mode: 'pessimistic_write' } });
                    if (!product || product.stock_quantity < item.quantity) {
                        throw new Error(`Product ${item.productId} unavailable or out of stock`);
                    }

                    totalAmount = Helper.roundMoney(totalAmount + product.price * item.quantity);

                    const orderItem = manager.create(OrderItem, {
                        product_id: product.id,
                        quantity: item.quantity,
                        unit_price: product.price,
                    });
                    orderItems.push(orderItem);

                    product.stock_quantity -= item.quantity;
                    await manager.save(product);
                }

                const order = manager.create(Order, {
                    user_id: userId,
                    total_amount: totalAmount,
                    status: OrderStatus.PENDING,
                    idempotency_key: idempotencyKey,
                });

                const savedOrder = await manager.save(order);

                for (const item of orderItems) {
                    item.order_id = savedOrder.id;
                    await manager.save(item);
                }

                // Pay for the order from within this same DB transaction, via the
                // wallet service's shared debit primitive, so stock/order changes and
                // payment succeed or roll back together. (Previously this called out
                // to WalletService.transfer with a 'SYSTEM_MARKETPLACE' counterparty
                // wallet that never existed, which meant every order unconditionally
                // failed at checkout, and did so in its own separate transaction that
                // could have left a payment committed with no order to show for it.)
                const paymentResult = await WalletService.debitWallet(
                    userId,
                    totalAmount,
                    `ORDER-${savedOrder.id}`,
                    `Payment for order ${savedOrder.id}`,
                    manager,
                );
                if (!paymentResult.success) throw new Error(paymentResult.message || 'Payment failed');

                savedOrder.status = OrderStatus.PAID;
                await manager.save(savedOrder);

                return savedOrder;
            });

            return { success: true, message: 'Order created successfully', data: result };
        } catch (error: any) {
            return { success: false, message: error.message, statusCode: 400 };
        }
    }
}
