import { LoggerService } from "@/services/logger";
import config from "./env";
import typeorm from "../database/connections/typeorm";

const { nodeEnv, db: { schema: DATABASE_SCHEMA } } = config;
const isTestEnv = nodeEnv === "test";

if (isTestEnv) {
    LoggerService.info("Test environment detected — skipping TypeORM init and migrations.");
} else {
    typeorm
        .initialize()
        .then(async () => {
            LoggerService.info("Database connection established.");

            if (DATABASE_SCHEMA) {
                const queryRunner = typeorm.createQueryRunner();
                try {
                    const schemaName = DATABASE_SCHEMA as string;
                    LoggerService.info(`Checking schema: ${schemaName}`);
                    const hasSchema = await queryRunner.hasSchema(schemaName);
                    if (!hasSchema) {
                        LoggerService.info(`Creating schema: ${schemaName}`);
                        await queryRunner.createSchema(schemaName, true);
                    }
                } catch (err) {
                    LoggerService.error("Failed while checking/creating schema:", err);
                    process.exit(1);
                } finally {
                    await queryRunner.release();
                }
            }

            if (nodeEnv === "development") {
                LoggerService.info("Running synchronize (dev only)...");
                await typeorm.synchronize().catch((e) => {
                    LoggerService.error("Failed to synchronize:", e);
                });
                LoggerService.info("Synchronization complete.");
            }

            try {
                const migrations = await typeorm.runMigrations();
                if (migrations.length > 0) {
                    LoggerService.info(`${migrations.length} migration(s) executed successfully.`);
                } else {
                    LoggerService.info("No pending migrations. Database is up to date.");
                }
            } catch (migrationError) {
                LoggerService.error("Failed to run migrations automatically:", migrationError);
                process.exit(1);
            }

            LoggerService.info("Database client connected and ready.");
        })
        .catch((e) => {
            LoggerService.error("Database client failed to connect:", e);
            process.exit(1);
        });
}

export default typeorm;
