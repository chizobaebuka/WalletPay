import { Entity, Column, ManyToMany, JoinTable, OneToOne } from 'typeorm';
import { BaseEntity } from './BaseEntity';
import { Role } from './Role';
import { Wallet } from './Wallet';

export enum UserStatus {
    PENDING = 'pending',
    ACTIVE = 'active',
    SUSPENDED = 'suspended',
}

@Entity('users')
export class User extends BaseEntity {
    @Column({ unique: true })
    email!: string;

    @Column({ unique: true, nullable: true })
    phone!: string;

    @Column({ select: false })
    password_hash!: string;

    @Column({ type: 'enum', enum: UserStatus, default: UserStatus.PENDING })
    status!: UserStatus;

    @Column({ nullable: true })
    first_name!: string;

    @Column({ nullable: true })
    last_name!: string;

    @Column({ nullable: true })
    kyc_status!: string;

    @Column({ nullable: true })
    bvn!: string;

    @ManyToMany(() => Role)
    @JoinTable({ name: 'user_roles' })
    roles!: Role[];

    @OneToOne(() => Wallet, (wallet) => wallet.user)
    wallet!: Wallet;
}
