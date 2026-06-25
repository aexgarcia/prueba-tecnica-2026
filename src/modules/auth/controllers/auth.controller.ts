import { Body, Controller, Get, Post } from '@nestjs/common';
import { RefreshTokenDto } from '../dto';
import type { AuthenticatedUser } from '../interfaces/authenticated-user.interface';
import { Auth, GetUser } from '../decorators';
import { AuthService } from '../services/auth.service';
import { LoginDto } from '../dto/login.dto';

@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) { }

    @Post('login')
    login(@Body() loginDto: LoginDto): Promise<Object> {
        return this.authService.login(loginDto);
    }

    @Post('refresh-token')
    refreshToken(@Body() refreshTokenDto: RefreshTokenDto): Promise<Object> {
        return this.authService.refreshToken(refreshTokenDto.refreshToken);
    }

    @Post('logout')
    @Auth()
    logout(@GetUser() user: AuthenticatedUser): Promise<Object> {
        return this.authService.logout(user);
    }

    @Get('me')
    @Auth()
    getAuthenticatedUser(
        @GetUser() user: AuthenticatedUser
    ) {
        return this.authService.getAuthenticatedUser(user);
    }
}
