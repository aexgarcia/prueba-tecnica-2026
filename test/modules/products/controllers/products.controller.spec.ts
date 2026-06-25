import { ProductsController } from '../../../../src/modules/products/controllers/products.controller';
import { ProductsService } from '../../../../src/modules/products/services/products.service';
import { Product } from '../../../../src/modules/products/entities/product.entity';

describe('ProductsController', () => {
    let controller: ProductsController;
    let productsService: jest.Mocked<Pick<ProductsService, 'create' | 'importFromCsv' | 'findAll' | 'findOne' | 'update' | 'remove'>>;

    const product = {
        id: '73ce178d-7f23-4655-8aad-777838476c55',
        name: 'Laptop Test',
        description: 'Laptop para pruebas',
        unitPrice: 3200.5,
        stock: 8,
        category: 'tecnologia',
    } as Product;

    beforeEach(() => {
        productsService = {
            create: jest.fn(),
            importFromCsv: jest.fn(),
            findAll: jest.fn(),
            findOne: jest.fn(),
            update: jest.fn(),
            remove: jest.fn(),
        };

        controller = new ProductsController(productsService as never);
    });

    it('debe crear productos usando ProductsService', async () => {
        const dto = {
            name: 'Laptop Test',
            description: 'Laptop para pruebas',
            unitPrice: 3200.5,
            stock: 8,
            category: 'tecnologia',
        };

        productsService.create.mockResolvedValue(product);

        await expect(controller.create(dto)).resolves.toBe(product);
        expect(productsService.create).toHaveBeenCalledWith(dto);
    });

    it('debe listar productos usando ProductsService', async () => {
        const query = { sort: 'nombre-ASC', limit: 10, page: 1, search_by_name: 'Laptop' };
        const expected = { data: [product], meta: { total: 1, page: 1, limit: 10, totalPages: 1 } };

        productsService.findAll.mockResolvedValue(expected);

        await expect(controller.findAll(query)).resolves.toBe(expected);
        expect(productsService.findAll).toHaveBeenCalledWith(query);
    });

    it('debe buscar un producto por id usando ProductsService', async () => {
        productsService.findOne.mockResolvedValue(product);

        await expect(controller.findOne(product.id)).resolves.toBe(product);
        expect(productsService.findOne).toHaveBeenCalledWith(product.id);
    });

    it('debe actualizar productos usando ProductsService', async () => {
        const dto = { stock: 9 };
        const expected = { ...product, stock: 9 } as Product;

        productsService.update.mockResolvedValue(expected);

        await expect(controller.update(product.id, dto)).resolves.toBe(expected);
        expect(productsService.update).toHaveBeenCalledWith(product.id, dto);
    });

    it('debe eliminar productos usando ProductsService', async () => {
        const expected = { message: 'Producto eliminado correctamente.' };

        productsService.remove.mockResolvedValue(expected);

        await expect(controller.remove(product.id)).resolves.toBe(expected);
        expect(productsService.remove).toHaveBeenCalledWith(product.id);
    });

    it('debe importar productos desde CSV usando ProductsService', async () => {
        const file = {
            originalname: 'products-import.csv',
            buffer: Buffer.from('name,description,unitPrice,stock,category'),
        };
        const expected = {
            message: 'Productos importados correctamente.',
            imported: 1,
            products: [product],
        };

        productsService.importFromCsv.mockResolvedValue(expected);

        await expect(controller.importFromCsv(file)).resolves.toBe(expected);
        expect(productsService.importFromCsv).toHaveBeenCalledWith(file);
    });
});
