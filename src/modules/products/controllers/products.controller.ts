import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Auth } from '../../auth/decorators';
import { CreateProductDto, ListProductsQueryDto, UpdateProductDto } from '../dto';
import { Product } from '../entities/product.entity';
import type { UploadedCsvFile } from '../interfaces/uploaded-csv-file.interface';
import { ProductsService } from '../services/products.service';

@Controller('products')
@Auth()
export class ProductsController {
    constructor(private readonly productsService: ProductsService) { }

    @Post()
    create(@Body() createProductDto: CreateProductDto): Promise<Product> {
        return this.productsService.create(createProductDto);
    }

    @Get()
    findAll(@Query() query: ListProductsQueryDto) {
        return this.productsService.findAll(query);
    }

    @Get(':id')
    findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Product> {
        return this.productsService.findOne(id);
    }

    @Patch(':id')
    update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateProductDto: UpdateProductDto,
    ): Promise<Product> {
        return this.productsService.update(id, updateProductDto);
    }

    @Delete(':id')
    remove(@Param('id', ParseUUIDPipe) id: string): Promise<{ message: string }> {
        return this.productsService.remove(id);
    }

    @Post('import/csv')
    @UseInterceptors(FileInterceptor('file'))
    importFromCsv(@UploadedFile() file: UploadedCsvFile) {
        return this.productsService.importFromCsv(file);
    }
}
