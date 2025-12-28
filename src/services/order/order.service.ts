import { Order, OrderStatus } from '@/database/models/Order';
import { OrderItem } from '@/database/models/OrderItem';
import { Product } from '@/database/models/Product';
import { WalletService } from '../wallet/wallet.service';
import typeorm from '@/config/database';
import { IServiceResponse } from '@/interfaces';

export class OrderService {
    static async createOrder(userId: string, items: { productId: string, quantity: number }[], idempotencyKey: string): Promise<IServiceResponse> {
        try {
            const result = await typeorm.transaction(async (manager) => {
                const existingOrder = await manager.findOne(Order, { where: { idempotency_key: idempotencyKey } });
                if (existingOrder) return existingOrder;

                let totalAmount = 0;
                const orderItems: OrderItem[] = [];

                for (const item of items) {
                    const product = await manager.findOne(Product, { where: { id: item.productId } });
                    if (!product || product.stock_quantity < item.quantity) {
                        throw new Error(`Product ${item.productId} unavailable or out of stock`);
                    }

                    totalAmount += Number(product.price) * item.quantity;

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

                const paymentResult = await WalletService.transfer(userId, 'SYSTEM_MARKETPLACE', totalAmount, `ORDER-${savedOrder.id}`);
                if (!paymentResult.success) {
                    throw new Error(paymentResult.message || 'Payment failed');
                }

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
