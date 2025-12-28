import "reflect-metadata";
import { DataSource, DataSourceOptions } from "typeorm";
import path from "path";
import config from "../../config/env";
import { SeederOptions } from "typeorm-extension";

const { STARTED, dialect, NODE_ENV, DATABASE_SCHEMA, ...options } = config;

const isStarted = STARTED === 'true';

const dataSourceOptions: DataSourceOptions & SeederOptions = {
    ...options,
    type: dialect as any,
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
