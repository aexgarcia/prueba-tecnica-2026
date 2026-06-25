import { Type } from "class-transformer";
import { IsInt, IsOptional, IsString, Matches, Max, Min } from "class-validator";

export class ListProductsQueryDto {
    @IsOptional()
    @IsString()
    @Matches(/^(name|nombre|unitPrice|precio|stock|category|categoria|createdAt|updatedAt)-(ASC|DESC|asc|desc)$/)
    readonly sort?: string;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(100)
    readonly limit?: number;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    readonly page?: number;

    @IsOptional()
    @IsString()
    readonly search_by_name?: string;
}
