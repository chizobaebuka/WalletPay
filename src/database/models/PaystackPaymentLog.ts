import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn } from 'typeorm';

@Entity('paystack_payment_logs')
export class PaystackPaymentLog {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ unique: true })
    reference!: string;

    @Column({ type: 'jsonb' })
    response_data!: any;

    @CreateDateColumn()
    created_at!: Date;
}
