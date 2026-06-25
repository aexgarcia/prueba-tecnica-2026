import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomUUID } from 'crypto';
import * as bcrypt from 'bcrypt'
import { Repository } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { AuthSession } from '../entities/auth-session.entity';
import { AuthenticatedUser } from '../interfaces/authenticated-user.interface';
import { JwtPayload } from '../interfaces/jwt-payload.interface';
import { RefreshTokenPayload } from '../interfaces/refresh-token-payload.interface';
import { LoginDto } from '../dto/login.dto';

const ACCESS_TOKEN_EXPIRES_IN = '10m';
const REFRESH_TOKEN_EXPIRES_IN = '7d';
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class AuthService {
    constructor(
        @InjectRepository(User) private readonly userRepository: Repository<User>,
        @InjectRepository(AuthSession) private readonly authSessionRepository: Repository<AuthSession>,
        private readonly jwtService: JwtService,
    ) { }

    async login(loginDto: LoginDto): Promise<Object> {
        const { password, username } = loginDto;
        const user_response = await this.userRepository.findOne({
            where: { username },
            relations: { role: true },
            select: { username: true, password: true, uuid: true, name: true, lastname: true, role: { id: true, name: true } } //! OJO!
        });

        if (!user_response)
            throw new BadRequestException(['Las credenciales son incorrectas']);

        if (!bcrypt.compareSync(password, user_response.password))
            throw new BadRequestException(['Las credenciales son incorrectas']);

        return this.createAuthResponse(user_response);
    }

    async refreshToken(refreshToken: string): Promise<Object> {
        const payload = this.verifyRefreshToken(refreshToken);
        const session = await this.authSessionRepository.findOne({
            where: { id: payload.sessionId },
            relations: { user: true },
        });

        if (!session || session.revokedAt || session.user.uuid !== payload.uuid) {
            throw new UnauthorizedException(['Refresh token no valido']);
        }

        if (session.refreshExpiresAt.getTime() <= Date.now()) {
            throw new UnauthorizedException(['Refresh token expirado']);
        }

        if (session.refreshTokenId !== payload.tokenId || session.refreshTokenHash !== this.hashToken(refreshToken)) {
            throw new UnauthorizedException(['Refresh token no valido']);
        }

        const user = await this.userRepository.findOne({
            where: { uuid: payload.uuid },
            relations: { role: true },
        });

        if (!user) {
            throw new UnauthorizedException(['Usuario no encontrado']);
        }

        return this.rotateSessionTokens(user, session);
    }

    async logout(user: AuthenticatedUser): Promise<Object> {
        const session = await this.authSessionRepository.findOne({
            where: { id: user.sessionId },
        });

        if (session && !session.revokedAt) {
            session.revokedAt = new Date();
            await this.authSessionRepository.save(session);
        }

        return {
            message: 'Sesion cerrada correctamente.',
        };
    }

    getAuthenticatedUser(user: AuthenticatedUser) {
        return this.toUserResponse(user);
    }

    private async createAuthResponse(user: User) {
        const session = this.authSessionRepository.create({
            user,
            refreshTokenId: randomUUID(),
            refreshTokenHash: '',
            refreshExpiresAt: this.getRefreshExpirationDate(),
            revokedAt: null,
        });

        const savedSession = await this.authSessionRepository.save(session);
        return this.rotateSessionTokens(user, savedSession);
    }

    private async rotateSessionTokens(user: User, session: AuthSession) {
        const refreshTokenId = randomUUID();
        const accessToken = this.getAccessToken({
            uuid: user.uuid,
            sessionId: session.id,
        });
        const refreshToken = this.getRefreshToken({
            uuid: user.uuid,
            sessionId: session.id,
            tokenId: refreshTokenId,
            tokenType: 'refresh',
        });

        session.refreshTokenId = refreshTokenId;
        session.refreshTokenHash = this.hashToken(refreshToken);
        session.refreshExpiresAt = this.getRefreshExpirationDate();
        await this.authSessionRepository.save(session);

        return {
            user: this.toUserResponse(user),
            accessToken,
            refreshToken,
        };
    }

    private getAccessToken(payload: JwtPayload) {
        return this.jwtService.sign(payload, {
            expiresIn: ACCESS_TOKEN_EXPIRES_IN,
        });
    }

    private getRefreshToken(payload: RefreshTokenPayload) {
        return this.jwtService.sign(payload, {
            expiresIn: REFRESH_TOKEN_EXPIRES_IN,
        });
    }

    private verifyRefreshToken(refreshToken: string): RefreshTokenPayload {
        try {
            const payload = this.jwtService.verify<RefreshTokenPayload>(refreshToken);

            if (payload.tokenType !== 'refresh') {
                throw new UnauthorizedException(['Refresh token no valido']);
            }

            return payload;
        } catch (error) {
            throw new UnauthorizedException(['Refresh token no valido']);
        }
    }

    private hashToken(token: string): string {
        return createHash('sha256').update(token).digest('hex');
    }

    private getRefreshExpirationDate(): Date {
        return new Date(Date.now() + REFRESH_TOKEN_TTL_MS);
    }

    private toUserResponse(user: User) {
        const { uuid, name, lastname, role } = user;
        return {
            uuid,
            name,
            lastname,
            role: {
                id: role.id,
                name: role.name,
            },
        };
    }
}
