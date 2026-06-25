import { Column, CreateDateColumn, DeleteDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { Role } from "./rol.entity";

@Entity()
export class User {
    @PrimaryGeneratedColumn("uuid")
    uuid!: string;

    @Column('text', { nullable: false })
    name!: string;//nombres

    @Column('text', { nullable: false })
    lastname!: string;//apellidos

    @Column('text', { nullable: false, unique: true })
    username!: string;//nombre de usuario

    @Column('text', { select: false })
    password!: string;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updateAt!: Date;

    //SoftDelete
    @DeleteDateColumn()
    deletedAt!: Date;

    @ManyToOne(() => Role, (typeUser) => typeUser.users)
    role!: Role;
}
