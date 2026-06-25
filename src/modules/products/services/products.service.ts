import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { CreateProductDto, ListProductsQueryDto, UpdateProductDto } from '../dto';
import { Product } from '../entities/product.entity';
import { UploadedCsvFile } from '../interfaces/uploaded-csv-file.interface';

type SortOrder = 'ASC' | 'DESC';
type ProductCsvColumn = keyof CreateProductDto;

@Injectable()
export class ProductsService {
    private readonly requiredCsvColumns: ProductCsvColumn[] = ['name', 'description', 'unitPrice', 'stock', 'category'];

    private readonly sortFields: Record<string, keyof Product> = {
        name: 'name',
        nombre: 'name',
        unitPrice: 'unitPrice',
        precio: 'unitPrice',
        stock: 'stock',
        category: 'category',
        categoria: 'category',
        createdAt: 'createdAt',
        updatedAt: 'updatedAt',
    };

    constructor(
        @InjectRepository(Product) private readonly productRepository: Repository<Product>,
    ) { }

    async create(createProductDto: CreateProductDto): Promise<Product> {
        const product = this.productRepository.create(createProductDto);
        return this.productRepository.save(product);
    }

    async findAll(query: ListProductsQueryDto) {
        const limit = query.limit ?? 10;
        const page = query.page ?? 1;
        const { field, order } = this.parseSort(query.sort);
        const [data, total] = await this.productRepository.findAndCount({
            where: query.search_by_name
                ? { name: ILike(`%${query.search_by_name}%`) }
                : undefined,
            order: {
                [field]: order,
            },
            take: limit,
            skip: (page - 1) * limit,
        });

        return {
            data,
            meta: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
        };
    }

    async findOne(id: string): Promise<Product> {
        const product = await this.productRepository.findOne({ where: { id } });

        if (!product) {
            throw new NotFoundException('Producto no encontrado.');
        }

        return product;
    }

    async update(id: string, updateProductDto: UpdateProductDto): Promise<Product> {
        const product = await this.productRepository.preload({
            id,
            ...updateProductDto,
        });

        if (!product) {
            throw new NotFoundException('Producto no encontrado.');
        }

        await this.productRepository.save(product);
        return this.findOne(id);
    }

    async remove(id: string): Promise<{ message: string }> {
        const deleteResponse = await this.productRepository.softDelete(id);

        if (!deleteResponse.affected) {
            throw new NotFoundException('Producto no encontrado.');
        }

        return {
            message: 'Producto eliminado correctamente.',
        };
    }

    private parseSort(sort?: string): { field: keyof Product, order: SortOrder } {
        if (!sort) {
            return { field: 'createdAt', order: 'DESC' };
        }

        const [rawField, rawOrder] = sort.split('-');
        return {
            field: this.sortFields[rawField],
            order: rawOrder.toUpperCase() as SortOrder,
        };
    }

    async importFromCsv(file: UploadedCsvFile) {
        if (!file?.buffer?.length) {
            throw new BadRequestException('Debes enviar un archivo CSV en el campo file.');
        }

        if (!file.originalname.toLowerCase().endsWith('.csv')) {
            throw new BadRequestException('El archivo debe tener extension .csv.');
        }

        const productsToCreate = this.parseProductsCsv(file.buffer.toString('utf8'));
        const products = this.productRepository.create(productsToCreate);
        const savedProducts = await this.productRepository.save(products);

        return {
            message: 'Productos importados correctamente.',
            imported: savedProducts.length,
            products: savedProducts,
        };
    }

    private parseProductsCsv(csvContent: string): CreateProductDto[] {
        const lines = csvContent
            .replace(/^\uFEFF/, '')
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter((line) => line.length > 0);

        if (lines.length < 2) {
            throw new BadRequestException('El CSV debe incluir encabezados y al menos un producto.');
        }

        const headers = this.parseCsvLine(lines[0]).map((header) => header.trim());
        const missingColumns = this.requiredCsvColumns.filter((column) => !headers.includes(column));

        if (missingColumns.length > 0) {
            throw new BadRequestException(`Faltan columnas requeridas en el CSV: ${missingColumns.join(', ')}.`);
        }

        return lines.slice(1).map((line, index) => {
            const rowNumber = index + 2;
            const values = this.parseCsvLine(line);
            const row = headers.reduce<Record<string, string>>((accumulator, header, headerIndex) => {
                accumulator[header] = values[headerIndex]?.trim() ?? '';
                return accumulator;
            }, {});
            const unitPrice = Number(row.unitPrice);
            const stock = Number(row.stock);

            if (!row.name || !row.description || !row.category) {
                throw new BadRequestException(`Fila ${rowNumber}: name, description y category son obligatorios.`);
            }

            if (!Number.isFinite(unitPrice) || unitPrice < 0) {
                throw new BadRequestException(`Fila ${rowNumber}: unitPrice debe ser un numero mayor o igual a 0.`);
            }

            if (!Number.isInteger(stock) || stock < 0) {
                throw new BadRequestException(`Fila ${rowNumber}: stock debe ser un entero mayor o igual a 0.`);
            }

            return {
                name: row.name,
                description: row.description,
                unitPrice,
                stock,
                category: row.category,
            };
        });
    }

    private parseCsvLine(line: string): string[] {
        const values: string[] = [];
        let currentValue = '';
        let isInsideQuotes = false;

        for (let index = 0; index < line.length; index++) {
            const currentCharacter = line[index];
            const nextCharacter = line[index + 1];

            if (currentCharacter === '"') {
                if (isInsideQuotes && nextCharacter === '"') {
                    currentValue += '"';
                    index++;
                } else {
                    isInsideQuotes = !isInsideQuotes;
                }

                continue;
            }

            if (currentCharacter === ',' && !isInsideQuotes) {
                values.push(currentValue);
                currentValue = '';
                continue;
            }

            currentValue += currentCharacter;
        }

        if (isInsideQuotes) {
            throw new BadRequestException('CSV mal formado: hay comillas sin cerrar.');
        }

        values.push(currentValue);
        return values;
    }
}
