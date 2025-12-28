import { Entity, Column } from 'typeorm';
import { BaseEntity } from './BaseEntity';

@Entity('products')
export class Product extends BaseEntity {
    @Column()
    name!: string;

    @Column({ type: 'decimal', precision: 20, scale: 2 })
    price!: number;

    @Column({ type: 'text', nullable: true })
    description!: string;

    @Column({ default: 0 })
    stock_quantity!: number;
}
