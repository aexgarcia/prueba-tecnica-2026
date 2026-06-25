import { BadRequestException, HttpException, HttpStatus, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateUserDto, SearchUserByUsernameDto, UpdateUserDto } from '../../dto';
import { Role } from '../../entities/rol.entity';
import { User } from '../../entities/user.entity';
import * as bcrypt from 'bcrypt'

@Injectable()
export class UserService {
    constructor(
        @InjectRepository(User) private readonly userRepository: Repository<User>,
        @InjectRepository(Role) private readonly roleRepository: Repository<Role>,
    ) { }

    async getUsers(): Promise<User[]> {
        const users = await this.userRepository.find({
            relations: {
                role: true,
            },
        });

        //Mensaje para cuando salga mal la consulta
        if (!users) throw new NotFoundException("Algo salió mal.");

        //Mensaje para cuando no se encuentren registros
        if (users && users.length == 0) throw new HttpException({
            status: HttpStatus.NOT_FOUND,
            error: 'No hay usuarios para mostrar.',
        }, HttpStatus.NOT_FOUND)

        return users;
    }

    async getUser({ username }: SearchUserByUsernameDto): Promise<User> {
        const user_response = await this.userRepository.findOne({ where: { username: username }, });
        //Mensaje para cuando salga mal la consulta
        if (!user_response) throw new NotFoundException("Algo salió mal.");

        //Mensaje para cuando no se encuentren registros
        if (user_response && user_response == null) throw new HttpException({
            status: HttpStatus.ACCEPTED,
            error: 'El usuario no existe.',
        }, HttpStatus.ACCEPTED)

        return user_response;
    }

    async createUser(createUserDto: CreateUserDto): Promise<User> {
        const { password, role, ...userData } = createUserDto;
        const frole = await this.roleRepository.findOne({ where: { id: role }, });

        if (!frole) {
            throw new NotFoundException('Rol no encontrado.');
        }

        const newUser = this.userRepository.create({ ...userData, role: frole, password: bcrypt.hashSync(password, 10) });

        return this.userRepository.save(newUser).catch((e) => {
            return this.handleDBErrors(e)
        });
    }

    async deleteUser(uid: string): Promise<Object> {
        const deleteResponse = await this.userRepository.softDelete(uid);
        if (!deleteResponse.affected) {
            throw new NotFoundException('Usuario no encontrado.');
        }

        return {
            status: HttpStatus.ACCEPTED,
            message: 'Usuario eliminado exitosamente.',
        }
    }

    async updateUser(updateUserDto: UpdateUserDto): Promise<User> {
        const { password, id_role, ...userData } = updateUserDto;
        const role_user = await this.roleRepository.findOne({ where: { id: id_role }, });

        if (!role_user) {
            throw new NotFoundException('Rol no encontrado.');
        }

        //TODO: Validar que la contraseña cumpla con los validaciones antes de llegar al servicio
        if (password != null) {
            if (password.length < 6) throw new HttpException({
                statusCode: HttpStatus.BAD_REQUEST,
                message: 'La contraseña debe contener como mínimo 6 caracteres.',
            }, HttpStatus.ACCEPTED)
        }

        const userUpdate = await this.userRepository.preload({
            ...userData,
            role: role_user,
            ...(password != null && { password: bcrypt.hashSync(password, 10) }),
        });

        if (!userUpdate) {
            throw new NotFoundException('Usuario no encontrado.')
        }

        await this.userRepository.save(userUpdate).catch((e) => {
            //TODO: Validar que la identificación y el nombre de usuario no se repitan en la base de datos, pero antes de llegar al servicio, para que no se genere un error 500, sino un error 400 con el mensaje correspondiente.
            const errors: string[] = [];
            if (/(value_identification)[\s\S]+(already exists)/.test(e.detail)) errors.push('La identificación ingresada ya pertenece a un usuario.')

            if (/(username)[\s\S]+(already exists)/.test(e.detail)) errors.push('El usuario ingresado ya pertenece a un registro.')

            if (errors.length > 0) throw new BadRequestException(errors);

            return e;
        });

        const updatedUser = await this.userRepository.findOne({
            where: { uuid: userUpdate.uuid },
            relations: {
                role: true,
            },
        });

        if (!updatedUser) {
            throw new NotFoundException('Usuario no encontrado.')
        }

        return updatedUser;
    }

    private handleDBErrors(error: any): never {
        if (error.code === '23505')
            throw new BadRequestException(error.detail);
        console.log(error)
        throw new InternalServerErrorException('Please check server logs');
    }

}
