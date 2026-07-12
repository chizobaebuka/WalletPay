import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from './BaseEntity';
import { Order } from './Order';
import { Product } from './Product';
import { decimalTransformer } from './transformers';

@Entity('order_items')
export class OrderItem extends BaseEntity {
    @ManyToOne(() => Order, (order: Order) => order.items)
    @JoinColumn({ name: 'order_id' })
    order!: Order;

    @Column()
    order_id!: string;

    @ManyToOne(() => Product)
    @JoinColumn({ name: 'product_id' })
    product!: Product;

    @Column()
    product_id!: string;

    @Column()
    quantity!: number;

    @Column({ type: 'decimal', precision: 20, scale: 2, transformer: decimalTransformer })
    unit_price!: number;
}
