import { IsInt, IsNumber, IsOptional, IsString, MaxLength, Min, MinLength } from "class-validator";

export class UpdateProductDto {
    @IsString()
    @IsOptional()
    @MinLength(2)
    @MaxLength(120)
    readonly name?: string;

    @IsString()
    @IsOptional()
    @MinLength(5)
    @MaxLength(500)
    readonly description?: string;

    @IsNumber()
    @IsOptional()
    @Min(0)
    readonly unitPrice?: number;

    @IsInt()
    @IsOptional()
    @Min(0)
    readonly stock?: number;

    @IsString()
    @IsOptional()
    @MinLength(2)
    @MaxLength(80)
    readonly category?: string;
}
