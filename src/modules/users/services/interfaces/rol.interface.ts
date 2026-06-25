import { Role } from "../../entities/rol.entity";

export interface TypeUserInterface {
    getTypesUser(): Promise<Role[]>;
    getPermissionsByType(id_type: number): Promise<Role>
}