import { BadRequestException, HttpException, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UserService } from '../../../../../src/modules/users/services/user/user.service';
import { Role } from '../../../../../src/modules/users/entities/rol.entity';
import { User } from '../../../../../src/modules/users/entities/user.entity';

const createMockRepository = () => ({
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    softDelete: jest.fn(),
    preload: jest.fn(),
});

describe('UserService', () => {
    let service: UserService;
    let userRepository: ReturnType<typeof createMockRepository>;
    let roleRepository: ReturnType<typeof createMockRepository>;

    const role = {
        id: 1,
        name: 'administrador',
    } as Role;

    const user = {
        uuid: 'a2c2fe2b-4d5d-4dc3-9b8a-8464f3f8358d',
        name: 'Admin',
        lastname: 'Principal',
        username: 'admin1',
        password: 'hashed-password',
        role,
    } as User;

    beforeEach(() => {
        userRepository = createMockRepository();
        roleRepository = createMockRepository();
        service = new UserService(userRepository as never, roleRepository as never);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('debe listar usuarios con su rol', async () => {
        userRepository.find.mockResolvedValue([user]);

        await expect(service.getUsers()).resolves.toEqual([user]);
        expect(userRepository.find).toHaveBeenCalledWith({
            relations: {
                role: true,
            },
        });
    });

    it('debe lanzar HttpException si no hay usuarios', async () => {
        userRepository.find.mockResolvedValue([]);

        await expect(service.getUsers()).rejects.toBeInstanceOf(HttpException);
    });

    it('debe obtener un usuario por username', async () => {
        userRepository.findOne.mockResolvedValue(user);

        await expect(service.getUser({ username: 'admin1' })).resolves.toBe(user);
        expect(userRepository.findOne).toHaveBeenCalledWith({
            where: { username: 'admin1' },
        });
    });

    it('debe crear usuario con password hasheado y rol asignado', async () => {
        const dto = {
            name: 'Admin',
            lastname: 'Principal',
            username: 'admin1',
            password: 'Admin123',
            role: role.id,
        };

        roleRepository.findOne.mockResolvedValue(role);
        userRepository.create.mockImplementation((data) => data);
        userRepository.save.mockImplementation(async (data) => ({
            uuid: user.uuid,
            ...data,
        }));

        const created = await service.createUser(dto) as User;

        expect(roleRepository.findOne).toHaveBeenCalledWith({ where: { id: role.id } });
        expect(userRepository.create).toHaveBeenCalledWith(expect.objectContaining({
            name: dto.name,
            lastname: dto.lastname,
            username: dto.username,
            role,
            password: expect.any(String),
        }));
        expect(created.password).not.toBe(dto.password);
        expect(bcrypt.compareSync(dto.password, created.password)).toBe(true);
    });

    it('debe lanzar NotFound al crear usuario con rol inexistente', async () => {
        roleRepository.findOne.mockResolvedValue(null);

        await expect(service.createUser({
            name: 'Admin',
            lastname: 'Principal',
            username: 'admin1',
            password: 'Admin123',
            role: 99,
        })).rejects.toBeInstanceOf(NotFoundException);
    });

    it('debe convertir error unique de BD en BadRequest al crear usuario', async () => {
        roleRepository.findOne.mockResolvedValue(role);
        userRepository.create.mockReturnValue(user);
        userRepository.save.mockRejectedValue({
            code: '23505',
            detail: 'username already exists',
        });

        await expect(service.createUser({
            name: 'Admin',
            lastname: 'Principal',
            username: 'admin1',
            password: 'Admin123',
            role: role.id,
        })).rejects.toBeInstanceOf(BadRequestException);
    });

    it('debe actualizar usuario y hashear password si viene en el DTO', async () => {
        const dto = {
            uuid: user.uuid,
            name: 'Admin',
            lastname: 'Actualizado',
            username: 'admin1',
            id_role: role.id,
            password: 'NewPass123',
        };
        const updatedUser = {
            ...user,
            lastname: dto.lastname,
            role,
        } as User;

        roleRepository.findOne.mockResolvedValue(role);
        userRepository.preload.mockImplementation(async (data) => ({
            ...user,
            ...data,
        }));
        userRepository.save.mockResolvedValue(updatedUser);
        userRepository.findOne.mockResolvedValue(updatedUser);

        await expect(service.updateUser(dto)).resolves.toBe(updatedUser);
        expect(userRepository.preload).toHaveBeenCalledWith(expect.objectContaining({
            uuid: dto.uuid,
            name: dto.name,
            lastname: dto.lastname,
            username: dto.username,
            role,
            password: expect.any(String),
        }));

        const preloadArg = userRepository.preload.mock.calls[0][0];
        expect(bcrypt.compareSync(dto.password, preloadArg.password)).toBe(true);
        expect(userRepository.findOne).toHaveBeenCalledWith({
            where: { uuid: dto.uuid },
            relations: {
                role: true,
            },
        });
    });

    it('debe lanzar NotFound al actualizar con rol inexistente', async () => {
        roleRepository.findOne.mockResolvedValue(null);

        await expect(service.updateUser({
            uuid: user.uuid,
            name: 'Admin',
            lastname: 'Principal',
            username: 'admin1',
            id_role: 99,
        })).rejects.toBeInstanceOf(NotFoundException);
    });

    it('debe eliminar usuario con soft delete', async () => {
        userRepository.softDelete.mockResolvedValue({ affected: 1 });

        await expect(service.deleteUser(user.uuid)).resolves.toEqual({
            status: 202,
            message: 'Usuario eliminado exitosamente.',
        });
        expect(userRepository.softDelete).toHaveBeenCalledWith(user.uuid);
    });

    it('debe lanzar NotFound al eliminar usuario inexistente', async () => {
        userRepository.softDelete.mockResolvedValue({ affected: 0 });

        await expect(service.deleteUser(user.uuid)).rejects.toBeInstanceOf(NotFoundException);
    });
});
