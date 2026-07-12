import { Entity, Column } from 'typeorm';
import { BaseEntity } from './BaseEntity';
import { decimalTransformer } from './transformers';

@Entity('products')
export class Product extends BaseEntity {
    @Column()
    name!: string;

    @Column({ type: 'decimal', precision: 20, scale: 2, transformer: decimalTransformer })
    price!: number;

    @Column({ type: 'text', nullable: true })
    description!: string;

    @Column({ default: 0 })
    stock_quantity!: number;
}
