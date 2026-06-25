import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { createHash } from 'crypto';
import { AuthService } from '../../../../src/modules/auth/services/auth.service';
import { AuthSession } from '../../../../src/modules/auth/entities/auth-session.entity';
import { User } from '../../../../src/modules/users/entities/user.entity';
import { Role } from '../../../../src/modules/users/entities/rol.entity';
import { AuthenticatedUser } from '../../../../src/modules/auth/interfaces/authenticated-user.interface';

const createMockRepository = () => ({
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
});

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

type JwtPayloadMock = {
    tokenType?: string;
    tokenId?: string;
    sessionId?: string;
    [key: string]: unknown;
};

type JwtServiceMock = {
    sign: jest.Mock<string, [payload: JwtPayloadMock, options?: unknown]>;
    verify: jest.Mock;
};

describe('AuthService', () => {
    let service: AuthService;
    let userRepository: ReturnType<typeof createMockRepository>;
    let authSessionRepository: ReturnType<typeof createMockRepository>;
    let jwtService: JwtServiceMock;

    const role = {
        id: 1,
        name: 'administrador',
    } as Role;

    const user = {
        uuid: 'a2c2fe2b-4d5d-4dc3-9b8a-8464f3f8358d',
        name: 'Admin',
        lastname: 'Principal',
        username: 'admin1',
        password: bcrypt.hashSync('Admin123', 10),
        role,
    } as User;

    beforeEach(() => {
        userRepository = createMockRepository();
        authSessionRepository = createMockRepository();
        jwtService = {
            sign: jest.fn<string, [payload: JwtPayloadMock, options?: unknown]>((payload) => {
                if (payload.tokenType === 'refresh') {
                    return `refresh-token-${payload.tokenId}`;
                }

                return `access-token-${payload.sessionId}`;
            }),
            verify: jest.fn(),
        };

        authSessionRepository.create.mockImplementation((data) => data);
        authSessionRepository.save.mockImplementation(async (entity) => ({
            id: entity.id ?? '7c590a75-3cc2-4f42-a069-54e590690d82',
            ...entity,
        }));

        service = new AuthService(
            userRepository as never,
            authSessionRepository as never,
            jwtService as never,
        );
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('debe iniciar sesion y crear una auth_session con accessToken y refreshToken', async () => {
        userRepository.findOne.mockResolvedValue(user);

        const response = await service.login({
            username: 'admin1',
            password: 'Admin123',
        }) as Record<string, unknown>;

        expect(userRepository.findOne).toHaveBeenCalledWith({
            where: { username: 'admin1' },
            relations: { role: true },
            select: {
                username: true,
                password: true,
                uuid: true,
                name: true,
                lastname: true,
                role: { id: true, name: true },
            },
        });
        expect(authSessionRepository.create).toHaveBeenCalledWith(expect.objectContaining({
            user,
            refreshTokenHash: '',
            revokedAt: null,
        }));
        expect(authSessionRepository.save).toHaveBeenCalledTimes(2);
        expect(response).toMatchObject({
            accessToken: 'access-token-7c590a75-3cc2-4f42-a069-54e590690d82',
            user: {
                uuid: user.uuid,
                name: user.name,
                lastname: user.lastname,
                role: {
                    id: role.id,
                    name: role.name,
                },
            },
        });
        expect(response.refreshToken).toEqual(expect.stringMatching(/^refresh-token-/));
        expect(response).not.toHaveProperty('token');
    });

    it('debe rechazar credenciales cuando el usuario no existe', async () => {
        userRepository.findOne.mockResolvedValue(null);

        await expect(service.login({
            username: 'admin1',
            password: 'Admin123',
        })).rejects.toBeInstanceOf(BadRequestException);
    });

    it('debe rechazar credenciales cuando el password no coincide', async () => {
        userRepository.findOne.mockResolvedValue(user);

        await expect(service.login({
            username: 'admin1',
            password: 'bad-pass',
        })).rejects.toBeInstanceOf(BadRequestException);
    });

    it('debe rotar el refresh token cuando la sesion sigue activa', async () => {
        const refreshToken = 'refresh-token-current';
        const session = {
            id: '7c590a75-3cc2-4f42-a069-54e590690d82',
            user,
            refreshTokenId: 'old-token-id',
            refreshTokenHash: hashToken(refreshToken),
            refreshExpiresAt: new Date(Date.now() + 60_000),
            revokedAt: null,
        } as AuthSession;

        jwtService.verify.mockReturnValue({
            uuid: user.uuid,
            sessionId: session.id,
            tokenId: 'old-token-id',
            tokenType: 'refresh',
        });
        authSessionRepository.findOne.mockResolvedValue(session);
        userRepository.findOne.mockResolvedValue(user);

        const response = await service.refreshToken(refreshToken) as Record<string, unknown>;

        expect(authSessionRepository.findOne).toHaveBeenCalledWith({
            where: { id: session.id },
            relations: { user: true },
        });
        expect(session.refreshTokenId).not.toBe('old-token-id');
        expect(session.refreshTokenHash).not.toBe(hashToken(refreshToken));
        expect(authSessionRepository.save).toHaveBeenCalledWith(session);
        expect(response).toMatchObject({
            accessToken: `access-token-${session.id}`,
            user: {
                uuid: user.uuid,
                name: user.name,
                lastname: user.lastname,
            },
        });
        expect(response.refreshToken).toEqual(expect.stringMatching(/^refresh-token-/));
    });

    it('debe rechazar un refresh token invalido', async () => {
        jwtService.verify.mockImplementation(() => {
            throw new Error('invalid token');
        });

        await expect(service.refreshToken('bad-refresh-token')).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('debe revocar la sesion en logout', async () => {
        const session = {
            id: '7c590a75-3cc2-4f42-a069-54e590690d82',
            revokedAt: null,
        } as AuthSession;
        const authenticatedUser = {
            ...user,
            sessionId: session.id,
        } as AuthenticatedUser;

        authSessionRepository.findOne.mockResolvedValue(session);

        const response = await service.logout(authenticatedUser);

        expect(authSessionRepository.findOne).toHaveBeenCalledWith({
            where: { id: session.id },
        });
        expect(session.revokedAt).toBeInstanceOf(Date);
        expect(authSessionRepository.save).toHaveBeenCalledWith(session);
        expect(response).toEqual({
            message: 'Sesion cerrada correctamente.',
        });
    });
});
