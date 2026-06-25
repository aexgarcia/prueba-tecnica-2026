import { Module } from '@nestjs/common';
import { UserService } from './services/user/user.service';

import { UserController } from './controllers/user/user.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { Role } from './entities/rol.entity';
import { UserExistsRule } from './dto/custom-validations/user-name-exists.validate';
import { AuthModule } from '../auth/auth.module';
import { TypeUserExistsRule } from './dto/custom-validations/validate-type-user-id';

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([User, Role])],
  controllers: [UserController],
  providers: [UserService, UserExistsRule, TypeUserExistsRule]
})
export class UsersModule { }
