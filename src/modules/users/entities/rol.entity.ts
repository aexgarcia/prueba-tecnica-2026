import { Column, CreateDateColumn, DeleteDateColumn, Entity, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import { User } from "./user.entity";

@Entity()
export class Role {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ nullable: false, unique: true })
    name!: string;//Nombre rol

    @CreateDateColumn()
    createdAt!: Date;

    //SoftDelete
    @DeleteDateColumn()
    deletedAt!: Date;

    @OneToMany(() => User, typeUserToUser => typeUserToUser.role)
    users!: User[];
}
