import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { Auth } from '../../../auth/decorators';
import { ValidRoles } from '../../../auth/interfaces/valid-roles';
import { CreateUserDto, SearchUserByUsernameDto, UpdateUserDto } from '../../dto';
import { User } from '../../entities/user.entity';
import { UserService } from '../../services/user/user.service';
import { HttpStatus } from '@nestjs/common';


@Controller('user')
export class UserController {
    constructor(private readonly userService: UserService) { }

    @Get()
    @Auth(ValidRoles.Administrador)
    getUsers(): Promise<User[]> {
        return this.userService.getUsers();
    }

    //No exponer esta API
    @Get('getuser')
    @Auth(ValidRoles.Administrador)
    getUser(@Body() SearchUserByUsernameDto: SearchUserByUsernameDto): Promise<User> {
        return this.userService.getUser(SearchUserByUsernameDto);
    }

    @Post()
    @Auth(ValidRoles.Administrador)
    createUser(@Body() createUserDto: CreateUserDto): Promise<User> {
        return this.userService.createUser(createUserDto);
    }

    @Delete(':uuid')
    @Auth(ValidRoles.Administrador)
    deleteUser(@Param('uuid', new ParseUUIDPipe({ errorHttpStatusCode: HttpStatus.NOT_ACCEPTABLE, })) uid: string): Promise<Object> {
        return this.userService.deleteUser(uid);
    }

    @Patch()
    @Auth(ValidRoles.Administrador)
    updateUser(@Body() updateUserDto: UpdateUserDto): Promise<User> {
        return this.userService.updateUser(updateUserDto);
    }
}
