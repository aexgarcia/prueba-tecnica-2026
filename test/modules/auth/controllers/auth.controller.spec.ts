import { AuthController } from '../../../../src/modules/auth/controllers/auth.controller';
import { AuthService } from '../../../../src/modules/auth/services/auth.service';
import { AuthenticatedUser } from '../../../../src/modules/auth/interfaces/authenticated-user.interface';

describe('AuthController', () => {
    let controller: AuthController;
    let authService: jest.Mocked<Pick<AuthService, 'login' | 'refreshToken' | 'logout' | 'getAuthenticatedUser'>>;

    beforeEach(() => {
        authService = {
            login: jest.fn(),
            refreshToken: jest.fn(),
            logout: jest.fn(),
            getAuthenticatedUser: jest.fn(),
        };

        controller = new AuthController(authService as never);
    });

    it('debe delegar login al AuthService', async () => {
        const dto = { username: 'admin1', password: 'Admin123' };
        const expected = { accessToken: 'access-token', refreshToken: 'refresh-token' };

        authService.login.mockResolvedValue(expected);

        await expect(controller.login(dto)).resolves.toBe(expected);
        expect(authService.login).toHaveBeenCalledWith(dto);
    });

    it('debe delegar refresh-token al AuthService', async () => {
        const expected = { accessToken: 'new-access-token', refreshToken: 'new-refresh-token' };

        authService.refreshToken.mockResolvedValue(expected);

        await expect(controller.refreshToken({ refreshToken: 'refresh-token' })).resolves.toBe(expected);
        expect(authService.refreshToken).toHaveBeenCalledWith('refresh-token');
    });

    it('debe delegar logout al AuthService', async () => {
        const user = { uuid: 'user-id', sessionId: 'session-id' } as AuthenticatedUser;
        const expected = { message: 'Sesion cerrada correctamente.' };

        authService.logout.mockResolvedValue(expected);

        await expect(controller.logout(user)).resolves.toBe(expected);
        expect(authService.logout).toHaveBeenCalledWith(user);
    });

    it('debe devolver el usuario autenticado desde /auth/me', () => {
        const user = { uuid: 'user-id', sessionId: 'session-id' } as AuthenticatedUser;
        const expected = {
            uuid: 'user-id',
            name: 'Admin',
            lastname: 'Principal',
            role: {
                id: 1,
                name: 'administrador',
            },
        };

        authService.getAuthenticatedUser.mockReturnValue(expected);

        expect(controller.getAuthenticatedUser(user)).toBe(expected);
        expect(authService.getAuthenticatedUser).toHaveBeenCalledWith(user);
    });
});
