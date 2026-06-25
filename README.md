# Product Catalog API

API RESTful construida con NestJS, TypeORM y PostgreSQL para administrar un catalogo de productos con autenticacion JWT, refresh tokens y logout con invalidación de sesión.

## Stack

- NestJS 11
- TypeScript
- TypeORM
- PostgreSQL
- Docker Compose
- JWT + Passport
- class-validator

## Arquitectura

El sistema usa una arquitectura modular por capas, inspirada en Clean Architecture y adaptada al estilo de NestJS.

La separacion principal es por modulos funcionales:

- `auth`: autenticacion, JWT, refresh token, logout, sesiones y guards.
- `users`: gestion de usuarios, roles, DTOs, entidades y validaciones.
- `products`: catalogo de productos, paginacion, busqueda, CRUD e importacion CSV.
- `config/database`: configuracion de conexion con TypeORM y PostgreSQL.

Dentro de cada modulo se separan responsabilidades:

- `controllers`: exponen endpoints HTTP y delegan la logica.
- `services`: concentran casos de uso y reglas de negocio.
- `dto`: validan y tipan los datos de entrada.
- `entities`: representan las tablas administradas por TypeORM.
- `guards`, `decorators`, `interfaces`: encapsulan seguridad, metadata y contratos internos.

No es una Clean Architecture pura con capas `domain`, `application` e `infrastructure` separadas fisicamente, pero si respeta la idea principal: los controladores no acceden directamente a la base de datos, la logica vive en servicios, y la persistencia queda abstraida mediante repositorios de TypeORM.

## Requisitos

- Node.js 20+
- npm
- Docker Desktop

## Configuración Local

Instala dependencias:

```bash
npm install
```

Crear el archivo de variables de entorno:

```bash
cp .env.example .env
```

En Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

El archivo `.env` debe crearse localmente y no se sube al repositorio porque contiene configuracion sensible, como credenciales de base de datos y `JWT_SECRET`. El repositorio solo debe incluir `.env.example` como plantilla, y `.env` queda ignorado por `.gitignore`.

Levanta PostgreSQL y pgAdmin:

```bash
docker compose up -d db pgadmin
```

El proyecto espera estas variables en `.env`:

```env
PORT=3000
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5432
DB_USER=admin-products
DB_NAME=bd-products
DB_PASSWORD=pt-products-2OZ6
DB_LOGGING=all
JWT_SECRET=productssystem2026
```

Ejecuta el script SQL con tablas, relaciones y datos base:

```powershell
Get-Content database/schema.sql | docker exec -i database_bf_products psql -U admin-products -d bd-products
```

Inicia la API:

```bash
npm run start:dev
```

La API queda disponible en `http://localhost:3000`.

pgAdmin queda disponible en `http://localhost:8300`.

Credenciales de pgAdmin:

```txt
email: admin@nestjs.com
password: root
```

## Usuarios De Prueba

El script SQL crea estos usuarios:

```txt
Administrador:
username: admin1
password: Admin123

Vendedor:
username: vendedor1
password: Vendedor123
```

Roles disponibles:

```txt
administrador
vendedor
```

## Autenticación

### Login

```txt
POST /auth/login
```

```json
{
  "username": "admin1",
  "password": "Admin123"
}
```

La respuesta incluye `accessToken` y `refreshToken`.

### Usuario Autenticado

```txt
GET /auth/me
Authorization: Bearer ACCESS_TOKEN
```

### Refrescar Token

```txt
POST /auth/refresh-token
```

```json
{
  "refreshToken": "REFRESH_TOKEN"
}
```

Este endpoint genera un nuevo `accessToken` y rota el `refreshToken`. El refresh token anterior queda invalidado.

### Logout

```txt
POST /auth/logout
Authorization: Bearer ACCESS_TOKEN
```

El logout revoca la sesión actual. Desde ese momento, el access token y el refresh token de esa sesión dejan de servir.

## Usuarios

Los endpoints de usuarios requieren token de administrador:

```txt
Authorization: Bearer ACCESS_TOKEN_ADMIN
Content-Type: application/json
```

### Registrar Usuario

```txt
POST /user
```

```json
{
  "name": "Carlos",
  "lastname": "Ramirez",
  "username": "carlos1",
  "role": 2,
  "password": "Carlos123"
}
```

Roles sembrados por `database/schema.sql`:

```txt
1 = administrador
2 = vendedor
```

### Listar Usuarios

```txt
GET /user
```

### Buscar Usuario Por Username

```txt
GET /user/getuser
```

```json
{
  "username": "vendedor1"
}
```

### Actualizar Usuario

```txt
PATCH /user
```

```json
{
  "uuid": "UUID_DEL_USUARIO",
  "name": "Carlos",
  "lastname": "Ramirez",
  "username": "carlos1",
  "id_role": 2,
  "password": "Carlos123"
}
```

### Eliminar Usuario

```txt
DELETE /user/:uuid
```

## Productos

Todos los endpoints de productos requieren:

```txt
Authorization: Bearer ACCESS_TOKEN
```

Los endpoints con body JSON usan `Content-Type: application/json`. La importación por CSV usa `multipart/form-data`.

### Registrar Producto

```txt
POST /products
Content-Type: application/json
```

```json
{
  "name": "Laptop Lenovo",
  "description": "Laptop para ventas corporativas",
  "unitPrice": 2599.9,
  "stock": 12,
  "category": "tecnologia"
}
```

### Listar Productos

```txt
GET /products
```

Filtros opcionales:

```txt
sort=nombre-ASC
limit=10
page=2
search_by_name=laptop
```

Ejemplo:

```txt
GET /products?sort=nombre-ASC&limit=10&page=1&search_by_name=laptop
```

Campos soportados para `sort`:

```txt
name, nombre, unitPrice, precio, stock, category, categoria, createdAt, updatedAt
```

### Buscar Producto Por ID

```txt
GET /products/:id
```

### Actualizar Producto

```txt
PATCH /products/:id
```

```json
{
  "name": "Laptop Lenovo Pro",
  "description": "Laptop actualizada para ventas corporativas",
  "unitPrice": 2499.9,
  "stock": 20,
  "category": "tecnologia"
}
```

Tambien puedes enviar solo los campos que quieres cambiar:

```json
{
  "stock": 18
}
```

### Eliminar Producto

```txt
DELETE /products/:id
```

La eliminación es logica con `DeleteDateColumn`.

## Endpoint Extra

### Importar Productos Desde CSV

```txt
POST /products/import/csv
Content-Type: multipart/form-data
Authorization: Bearer ACCESS_TOKEN
```

Se eligio este endpoint extra porque en un catalogo de productos es comun cargar inventario inicial o actualizar lotes desde hojas de calculo exportadas a CSV. Esto permite probar el sistema con muchos registros rapidamente y facilita validar paginacion, busqueda por nombre y ordenamiento sin crear producto por producto manualmente.

En Postman usa `Body` -> `form-data`:

```txt
Key: file
Type: File
Value: products-import.csv
```

No agregues manualmente el header `Content-Type`. Postman debe generarlo automaticamente con el `boundary` del `multipart/form-data`. Si se escribe manualmente, Nest puede no recibir el archivo.

Pasos en Postman:

```txt
1. POST http://localhost:3000/products/import/csv
2. Authorization -> Bearer Token -> ACCESS_TOKEN
3. Body -> form-data
4. Key: file
5. En el selector de la key cambia Text por File
6. En Value selecciona products-import.csv
7. Send
```

El archivo de ejemplo esta en la raiz del proyecto:

```txt
products-import.csv
```

Columnas requeridas:

```txt
name,description,unitPrice,stock,category
```

Ejemplo de contenido:

```csv
name,description,unitPrice,stock,category
Laptop Lenovo,Laptop para ventas corporativas,2599.90,12,tecnologia
Mouse Logitech,Mouse inalambrico para oficina,89.90,25,tecnologia
```

Despues de importar puedes probar paginado:

```txt
GET /products?limit=5&page=1
GET /products?limit=5&page=2
GET /products?sort=nombre-ASC&limit=10&page=1
```

## Endpoints Cubiertos

Autenticación:

- `POST /auth/login`
- `POST /auth/logout`
- `POST /auth/refresh-token`
- `GET /auth/me`

Usuarios:

- `POST /user`
- `GET /user`
- `GET /user/getuser`
- `PATCH /user`
- `DELETE /user/:uuid`

Productos:

- `POST /products`
- `POST /products/import/csv`
- `GET /products`
- `GET /products/:id`
- `PATCH /products/:id`
- `DELETE /products/:id`

## Pruebas Unitarias

Se agregaron pruebas unitarias en `test/modules` siguiendo la estructura de los modulos:

- `auth/controllers`
- `auth/services`
- `products/controllers`
- `products/services`
- `users/controllers`
- `users/services`

Ejecutar pruebas:

```bash
npm test
```

Estado actual verificado:

```txt
Test Suites: 6 passed, 6 total
Tests: 43 passed, 43 total
```

## Base De Datos

El script principal esta en `database/schema.sql`.

Incluye:

- Tabla `role`
- Tabla `user`
- Tabla `auth_session`
- Tabla `product`
- Relaciones entre usuarios, roles y sesiones
- Seed de roles y usuarios de prueba

TypeORM tambien tiene `synchronize: true` para facilitar el levantamiento local.

## Validaciones Y Diseño

- La API usa `ValidationPipe` global con `whitelist`, `transform` y conversión implicita.
- El `accessToken` dura 10 minutos.
- El `refreshToken` dura 7 dias.
- Cada login crea una sesion en `auth_session`.
- El refresh token se guarda hasheado y se rota al refrescar.
- Al hacer logout se revoca la sesión actual.
- Los productos usan soft delete.

## Comandos Utiles

Compilar:

```bash
npm run build
```

Validar TypeScript sin emitir archivos:

```bash
npx tsc --noEmit --incremental false
```

Recrear la base de datos local desde cero:

```powershell
docker compose down -v
docker compose up -d db pgadmin
Get-Content database/schema.sql | docker exec -i database_bf_products psql -U admin-products -d bd-products
```
