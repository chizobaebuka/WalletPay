import "reflect-metadata";
import { DataSource, DataSourceOptions } from "typeorm";
import path from "path";
import config from "../../config/env";
import { SeederOptions } from "typeorm-extension";

const isStarted = config.started === 'true';

const dataSourceOptions: DataSourceOptions & SeederOptions = {
    type: config.db.dialect as any,
    host: config.db.host,
    port: config.db.port,
    username: config.db.username,
    password: config.db.password,
    database: config.db.database,
    // Postgres connection pool size — see the DB_POOL_MAX comment in config/env.ts.
    extra: { max: config.db.poolMax },
    entities: [
        path.resolve(
            __dirname,
            isStarted ? "../../models/*.js" : "../models/*.ts"
        ),
    ],
    migrations: [
        path.resolve(
            __dirname,
            isStarted ? "../migrations/*.js" : "../migrations/*.ts"
        ),
    ],
    logging: false,
    factories: [isStarted ? './dist/database/factories/*.js' : './src/database/factories/*.ts'],
    seeds: [isStarted ? './dist/database/seeders/*.js' : './src/database/seeders/*.ts']
};

export default new DataSource(dataSourceOptions);
