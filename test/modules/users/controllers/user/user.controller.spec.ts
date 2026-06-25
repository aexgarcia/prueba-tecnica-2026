import { UserController } from '../../../../../src/modules/users/controllers/user/user.controller';
import { UserService } from '../../../../../src/modules/users/services/user/user.service';
import { User } from '../../../../../src/modules/users/entities/user.entity';

describe('UserController', () => {
    let controller: UserController;
    let userService: jest.Mocked<Pick<UserService, 'getUsers' | 'getUser' | 'createUser' | 'deleteUser' | 'updateUser'>>;

    const user = {
        uuid: 'a2c2fe2b-4d5d-4dc3-9b8a-8464f3f8358d',
        name: 'Admin',
        lastname: 'Principal',
        username: 'admin1',
    } as User;

    beforeEach(() => {
        userService = {
            getUsers: jest.fn(),
            getUser: jest.fn(),
            createUser: jest.fn(),
            deleteUser: jest.fn(),
            updateUser: jest.fn(),
        };

        controller = new UserController(userService as never);
    });

    it('debe listar usuarios usando UserService', async () => {
        userService.getUsers.mockResolvedValue([user]);

        await expect(controller.getUsers()).resolves.toEqual([user]);
        expect(userService.getUsers).toHaveBeenCalled();
    });

    it('debe buscar usuario por username usando UserService', async () => {
        const dto = { username: 'admin1' };

        userService.getUser.mockResolvedValue(user);

        await expect(controller.getUser(dto)).resolves.toBe(user);
        expect(userService.getUser).toHaveBeenCalledWith(dto);
    });

    it('debe crear usuario usando UserService', async () => {
        const dto = {
            name: 'Admin',
            lastname: 'Principal',
            username: 'admin1',
            password: 'Admin123',
            role: 1,
        };

        userService.createUser.mockResolvedValue(user);

        await expect(controller.createUser(dto)).resolves.toBe(user);
        expect(userService.createUser).toHaveBeenCalledWith(dto);
    });

    it('debe eliminar usuario usando UserService', async () => {
        const expected = { status: 202, message: 'Usuario eliminado exitosamente.' };

        userService.deleteUser.mockResolvedValue(expected);

        await expect(controller.deleteUser(user.uuid)).resolves.toBe(expected);
        expect(userService.deleteUser).toHaveBeenCalledWith(user.uuid);
    });

    it('debe actualizar usuario usando UserService', async () => {
        const dto = {
            uuid: user.uuid,
            name: 'Admin',
            lastname: 'Principal',
            username: 'admin1',
            id_role: 1,
        };

        userService.updateUser.mockResolvedValue(user);

        await expect(controller.updateUser(dto)).resolves.toBe(user);
        expect(userService.updateUser).toHaveBeenCalledWith(dto);
    });
});
