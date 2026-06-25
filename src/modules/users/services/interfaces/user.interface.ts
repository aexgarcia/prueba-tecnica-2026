import { CreateUserDto, SearchUserByUsernameDto, UpdateUserDto } from "../../dto";
import { User } from "../../entities/user.entity";

export interface UserInterface {
    getUsers(): Promise<User[]>;
    getUser({ username }: SearchUserByUsernameDto): Promise<User>;
    createUser({ }: CreateUserDto): Promise<User>;
    deleteUser(uid: string): Promise<Object>;
    updateUser({ }: UpdateUserDto);
}