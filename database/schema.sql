CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS "role" (
    "id" SERIAL PRIMARY KEY,
    "name" varchar NOT NULL UNIQUE,
    "createdAt" timestamp NOT NULL DEFAULT now(),
    "deletedAt" timestamp NULL
);

CREATE TABLE IF NOT EXISTS "user" (
    "uuid" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    "name" text NOT NULL,
    "lastname" text NOT NULL,
    "username" text NOT NULL UNIQUE,
    "password" text NOT NULL,
    "createdAt" timestamp NOT NULL DEFAULT now(),
    "updateAt" timestamp NOT NULL DEFAULT now(),
    "deletedAt" timestamp NULL,
    "roleId" integer NULL,
    CONSTRAINT "FK_user_role" FOREIGN KEY ("roleId") REFERENCES "role"("id")
);

CREATE TABLE IF NOT EXISTS "auth_session" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    "refreshTokenId" text NOT NULL UNIQUE,
    "refreshTokenHash" text NOT NULL,
    "refreshExpiresAt" timestamp NOT NULL,
    "revokedAt" timestamp NULL,
    "createdAt" timestamp NOT NULL DEFAULT now(),
    "updatedAt" timestamp NOT NULL DEFAULT now(),
    "userUuid" uuid NOT NULL,
    CONSTRAINT "FK_auth_session_user" FOREIGN KEY ("userUuid") REFERENCES "user"("uuid")
);

CREATE TABLE IF NOT EXISTS "product" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    "name" text NOT NULL,
    "description" text NOT NULL,
    "unitPrice" numeric(10, 2) NOT NULL,
    "stock" integer NOT NULL,
    "category" text NOT NULL,
    "createdAt" timestamp NOT NULL DEFAULT now(),
    "updatedAt" timestamp NOT NULL DEFAULT now(),
    "deletedAt" timestamp NULL
);

INSERT INTO "role" ("name")
VALUES ('administrador'), ('vendedor')
ON CONFLICT ("name") DO NOTHING;

INSERT INTO "user" ("uuid", "name", "lastname", "username", "password", "roleId")
VALUES
(
    '194ae040-e3f2-4f32-baf1-f8ee10a30088',
    'Admin',
    'Principal',
    'admin1',
    '$2b$10$.nkOnSqrFFGrzm9DgZAXHeNqUxc.a99aM/FIkuHLMdBHPJOPA62ae',
    (SELECT "id" FROM "role" WHERE "name" = 'administrador')
),
(
    'ceafb1bf-7573-4e5a-86dc-116c83b39b4a',
    'Vendedor',
    'Principal',
    'vendedor1',
    '$2b$10$FyzAVhVtF5Fxu0O0JM/Hgu2SueIVMytp75R4P5Ris2.xjAxRhnMXe',
    (SELECT "id" FROM "role" WHERE "name" = 'vendedor')
)
ON CONFLICT ("username") DO NOTHING;
