import { DynamicModule } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import type { TypeOrmModuleOptions } from "@nestjs/typeorm";
import { Environment } from "../common/enum";

export const DatabaseProvider: DynamicModule = TypeOrmModule.forRootAsync({
    inject: [ConfigService],
    async useFactory(config: ConfigService) {
        const isDevelopmentEnv = config.get("NODE_ENV") !== Environment.Production;

        const dbConfig = {
            type: 'postgres',
            ssl: isDevelopmentEnv ? false : {
                rejectUnauthorized: false,
                sslmode: 'require',
            },
            host: config.get("DB_HOST"),
            port: +config.get("DB_PORT"),
            username: config.get("DB_USER"),
            password: config.get("DB_PASSWORD"),
            database: config.get("DB_NAME"),
            autoLoadEntities: true,
            synchronize: true,
            //logging: config.get("DB_LOGGING"),
        } as TypeOrmModuleOptions

        return dbConfig;
    }
})
