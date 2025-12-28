import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from './BaseEntity';
import { User } from './User';

@Entity('notifications')
export class Notification extends BaseEntity {
    @ManyToOne(() => User)
    @JoinColumn({ name: 'user_id' })
    user!: User;

    @Column()
    user_id!: string;

    @Column()
    title!: string;

    @Column({ type: 'text' })
    message!: string;

    @Column({ default: false })
    read_status!: boolean;
}
