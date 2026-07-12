import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from './BaseEntity';
import { Wallet } from './Wallet';
import { decimalTransformer } from './transformers';

export enum TransactionType {
    CREDIT = 'credit',
    DEBIT = 'debit',
}

export enum TransactionStatus {
    PENDING = 'pending',
    SUCCESS = 'success',
    FAILED = 'failed',
}

@Entity('transactions')
export class Transaction extends BaseEntity {
    @ManyToOne(() => Wallet)
    @JoinColumn({ name: 'wallet_id' })
    wallet!: Wallet;

    @Column()
    wallet_id!: string;

    @Column({ type: 'decimal', precision: 20, scale: 2, transformer: decimalTransformer })
    amount!: number;

    @Column({ type: 'enum', enum: TransactionType })
    type!: TransactionType;

    @Column({ type: 'enum', enum: TransactionStatus, default: TransactionStatus.PENDING })
    status!: TransactionStatus;

    @Column({ unique: true })
    reference!: string;

    @Column({ nullable: true })
    narration!: string;
}
