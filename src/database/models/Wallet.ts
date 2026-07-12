import { Entity, Column, OneToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from './BaseEntity';
import { User } from './User';
import { decimalTransformer } from './transformers';

@Entity('wallets')
export class Wallet extends BaseEntity {
    @Column({ type: 'decimal', precision: 20, scale: 2, default: 0, transformer: decimalTransformer })
    balance!: number;

    @Column({ type: 'decimal', precision: 20, scale: 2, default: 0, transformer: decimalTransformer })
    ledger_balance!: number;

    @OneToOne(() => User, (user) => user.wallet)
    @JoinColumn({ name: 'user_id' })
    user!: User;

    @Column({ unique: true })
    user_id!: string;
}
