import { IsInt, IsNotEmpty, IsNumber, IsString, MaxLength, Min, MinLength } from "class-validator";

export class CreateProductDto {
    @IsString()
    @IsNotEmpty()
    @MinLength(2)
    @MaxLength(120)
    readonly name!: string;

    @IsString()
    @IsNotEmpty()
    @MinLength(5)
    @MaxLength(500)
    readonly description!: string;

    @IsNumber()
    @Min(0)
    readonly unitPrice!: number;

    @IsInt()
    @Min(0)
    readonly stock!: number;

    @IsString()
    @IsNotEmpty()
    @MinLength(2)
    @MaxLength(80)
    readonly category!: string;
}
