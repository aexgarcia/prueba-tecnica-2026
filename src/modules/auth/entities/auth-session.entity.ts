import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { User } from "../../users/entities/user.entity";

@Entity('auth_session')
export class AuthSession {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column('text', { unique: true })
    refreshTokenId!: string;

    @Column('text')
    refreshTokenHash!: string;

    @Column('timestamp')
    refreshExpiresAt!: Date;

    @Column('timestamp', { nullable: true })
    revokedAt!: Date | null;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;

    @ManyToOne(() => User, { nullable: false })
    user!: User;
}
