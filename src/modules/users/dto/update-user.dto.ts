import { IsNotEmpty, IsNumber, IsOptional, IsUUID, Matches, MaxLength, MinLength } from "class-validator";

export class UpdateUserDto {
    //Validando el campo UUID
    @IsNotEmpty({
        message: 'El campo nombre es requerido',
    })
    @IsUUID()
    readonly uuid!: string;

    //Validando el campo para nombres
    @IsNotEmpty({
        message: 'El campo nombre es requerido',
    })
    @MinLength(2, {
        message: 'El campo nombre debe contener 3 caracteres como mínimo',
    })
    @MaxLength(60, {
        message: 'El campo nombre solo puede contener 60 caracteres como máximo',
    })
    @Matches(RegExp('^[A-Za-zıöüçğşİÖÜÇĞŞñÑáéíóúÁÉÍÓÚ ]+$'), { message: 'El campo nombte solo puede contener letras' })
    readonly name!: string;

    //Validando el campo para apellidos
    @IsNotEmpty({
        message: 'El campo usuario es requerido',
    })
    @MinLength(7, {
        message: 'El campo apellidos debe contener 7 caracteres como mínimo',
    })
    @MaxLength(60, {
        message: 'El campo apellidos solo puede contener 60 caracteres como máximo',
    })
    @Matches(RegExp('^[A-Za-zıöüçğşİÖÜÇĞŞñÑáéíóúÁÉÍÓÚ ]+$'), { message: 'El campo apellidos solo puede contener letras' })
    readonly lastname!: string;

    //Validando el campo para usuario
    @IsNotEmpty({
        message: 'El campo nombre de usuario es requerido',
    })
    @MinLength(6, {
        message: 'El campo nombre de usuario debe contener 6 caracteres como mínimo',
    })
    @MaxLength(16, {
        message: 'El campo nombre de usuario solo puede contener 16 caracteres como máximo',
    })
    @Matches(RegExp('^[A-Za-zıöüçğşİÖÜÇĞŞñÑáéíóúÁÉÍÓÚ0-9 ]+$'), { message: 'El campo nombre de usuario debe contener solo letras y números' })
    readonly username!: string;

    //Validando el campo tipo de usuario
    @IsNumber()
    @IsNotEmpty({
        message: 'El campo rol es requerido',
    })
    readonly id_role!: number;

    //Validando el campo contraseña
    @MaxLength(20, {
        message: 'La contraseña solo puede contener 20 caracteres como máximo',
    })
    @IsOptional()
    readonly password?: string;
}
