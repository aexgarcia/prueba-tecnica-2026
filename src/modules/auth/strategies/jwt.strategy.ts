import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { InjectRepository } from "@nestjs/typeorm";
import { ExtractJwt, Strategy } from 'passport-jwt';
import { User } from "../../users/entities/user.entity";
import { Repository } from "typeorm";
import { AuthSession } from "../entities/auth-session.entity";
import { AuthenticatedUser } from "../interfaces/authenticated-user.interface";
import { JwtPayload } from "../interfaces/jwt-payload.interface";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    constructor(
        @InjectRepository(User)
        private readonly userRepository: Repository<User>,
        @InjectRepository(AuthSession)
        private readonly authSessionRepository: Repository<AuthSession>,
        configService: ConfigService
    ) {
        super({
            secretOrKey: configService.get('JWT_SECRET'),
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
        });
    }

    async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
        const { uuid, sessionId } = payload;

        if (!sessionId)
            throw new UnauthorizedException(['Token no valido'])

        const session = await this.authSessionRepository.findOne({
            where: { id: sessionId },
            relations: { user: true }
        });

        if (!session || session.revokedAt || session.user.uuid !== uuid)
            throw new UnauthorizedException(['Token no valido'])

        const user = await this.userRepository.findOne({
            where: { uuid },
            relations: { role: true }
        });

        if (!user)
            throw new UnauthorizedException(['Token no válido'])

        return Object.assign(user, { sessionId });
    }
}
