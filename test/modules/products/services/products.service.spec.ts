import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ProductsService } from '../../../../src/modules/products/services/products.service';
import { Product } from '../../../../src/modules/products/entities/product.entity';

const createMockRepository = () => ({
    create: jest.fn(),
    save: jest.fn(),
    findAndCount: jest.fn(),
    findOne: jest.fn(),
    preload: jest.fn(),
    softDelete: jest.fn(),
});

describe('ProductsService', () => {
    let service: ProductsService;
    let productRepository: ReturnType<typeof createMockRepository>;

    const product = {
        id: '73ce178d-7f23-4655-8aad-777838476c55',
        name: 'Laptop Test',
        description: 'Laptop para pruebas',
        unitPrice: 3200.5,
        stock: 8,
        category: 'tecnologia',
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
        deletedAt: null,
    } as Product;

    beforeEach(() => {
        productRepository = createMockRepository();
        service = new ProductsService(productRepository as never);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('debe crear un producto', async () => {
        const dto = {
            name: 'Mouse Logitech',
            description: 'Mouse para pruebas',
            unitPrice: 89.9,
            stock: 25,
            category: 'tecnologia',
        };

        productRepository.create.mockReturnValue(product);
        productRepository.save.mockResolvedValue(product);

        await expect(service.create(dto)).resolves.toBe(product);
        expect(productRepository.create).toHaveBeenCalledWith(dto);
        expect(productRepository.save).toHaveBeenCalledWith(product);
    });

    it('debe listar productos con paginacion y orden por defecto', async () => {
        productRepository.findAndCount.mockResolvedValue([[product], 1]);

        const response = await service.findAll({});

        expect(productRepository.findAndCount).toHaveBeenCalledWith({
            where: undefined,
            order: { createdAt: 'DESC' },
            take: 10,
            skip: 0,
        });
        expect(response).toEqual({
            data: [product],
            meta: {
                total: 1,
                page: 1,
                limit: 10,
                totalPages: 1,
            },
        });
    });

    it('debe listar productos filtrando por nombre y ordenando por alias nombre', async () => {
        productRepository.findAndCount.mockResolvedValue([[product], 12]);

        const response = await service.findAll({
            sort: 'nombre-ASC',
            limit: 5,
            page: 2,
            search_by_name: 'Laptop',
        });

        expect(productRepository.findAndCount).toHaveBeenCalledWith({
            where: { name: expect.any(Object) },
            order: { name: 'ASC' },
            take: 5,
            skip: 5,
        });
        expect(response.meta).toEqual({
            total: 12,
            page: 2,
            limit: 5,
            totalPages: 3,
        });
    });

    it('debe obtener un producto por id', async () => {
        productRepository.findOne.mockResolvedValue(product);

        await expect(service.findOne(product.id)).resolves.toBe(product);
        expect(productRepository.findOne).toHaveBeenCalledWith({
            where: { id: product.id },
        });
    });

    it('debe lanzar NotFound cuando el producto no existe', async () => {
        productRepository.findOne.mockResolvedValue(null);

        await expect(service.findOne(product.id)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('debe actualizar un producto existente', async () => {
        const updatedProduct = { ...product, stock: 9 } as Product;

        productRepository.preload.mockResolvedValue(updatedProduct);
        productRepository.save.mockResolvedValue(updatedProduct);
        productRepository.findOne.mockResolvedValue(updatedProduct);

        await expect(service.update(product.id, { stock: 9 })).resolves.toBe(updatedProduct);
        expect(productRepository.preload).toHaveBeenCalledWith({
            id: product.id,
            stock: 9,
        });
        expect(productRepository.save).toHaveBeenCalledWith(updatedProduct);
    });

    it('debe lanzar NotFound al actualizar un producto inexistente', async () => {
        productRepository.preload.mockResolvedValue(null);

        await expect(service.update(product.id, { stock: 9 })).rejects.toBeInstanceOf(NotFoundException);
    });

    it('debe eliminar un producto con soft delete', async () => {
        productRepository.softDelete.mockResolvedValue({ affected: 1 });

        await expect(service.remove(product.id)).resolves.toEqual({
            message: 'Producto eliminado correctamente.',
        });
        expect(productRepository.softDelete).toHaveBeenCalledWith(product.id);
    });

    it('debe lanzar NotFound al eliminar un producto inexistente', async () => {
        productRepository.softDelete.mockResolvedValue({ affected: 0 });

        await expect(service.remove(product.id)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('debe importar productos desde un archivo CSV', async () => {
        const csvFile = {
            originalname: 'products-import.csv',
            buffer: Buffer.from([
                'name,description,unitPrice,stock,category',
                'Laptop Lenovo,Laptop para ventas corporativas,2599.90,12,tecnologia',
                '"Mouse, Logitech",Mouse inalambrico para oficina,89.90,25,tecnologia',
            ].join('\n')),
        };
        const productsToSave = [
            {
                name: 'Laptop Lenovo',
                description: 'Laptop para ventas corporativas',
                unitPrice: 2599.90,
                stock: 12,
                category: 'tecnologia',
            },
            {
                name: 'Mouse, Logitech',
                description: 'Mouse inalambrico para oficina',
                unitPrice: 89.90,
                stock: 25,
                category: 'tecnologia',
            },
        ];
        const savedProducts = productsToSave.map((item, index) => ({
            id: `product-${index + 1}`,
            ...item,
        })) as Product[];

        productRepository.create.mockReturnValue(savedProducts);
        productRepository.save.mockResolvedValue(savedProducts);

        await expect(service.importFromCsv(csvFile)).resolves.toEqual({
            message: 'Productos importados correctamente.',
            imported: 2,
            products: savedProducts,
        });
        expect(productRepository.create).toHaveBeenCalledWith(productsToSave);
        expect(productRepository.save).toHaveBeenCalledWith(savedProducts);
    });

    it('debe rechazar la importacion cuando no se envia archivo CSV', async () => {
        await expect(service.importFromCsv(undefined as never)).rejects.toBeInstanceOf(BadRequestException);
    });

    it('debe rechazar la importacion cuando falta una columna requerida', async () => {
        const csvFile = {
            originalname: 'products-import.csv',
            buffer: Buffer.from([
                'name,description,unitPrice,stock',
                'Laptop Lenovo,Laptop para ventas corporativas,2599.90,12',
            ].join('\n')),
        };

        await expect(service.importFromCsv(csvFile)).rejects.toBeInstanceOf(BadRequestException);
        expect(productRepository.create).not.toHaveBeenCalled();
        expect(productRepository.save).not.toHaveBeenCalled();
    });
});
