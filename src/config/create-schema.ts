import typeorm from "../database/connections/typeorm";
import config from "./env";

async function createSchema() {
    const schemaName = config.DATABASE_SCHEMA as string;
    if (!schemaName) {
        console.log("No DATABASE_SCHEMA defined in environment.");
        return;
    }

    await typeorm.initialize();
    const queryRunner = typeorm.createQueryRunner();

    try {
        console.log(`Checking/Creating schema: ${schemaName}`);
        await queryRunner.createSchema(schemaName, true);
        console.log(`Schema ${schemaName} is ready.`);
    } catch (err) {
        console.error("Error creating schema:", err);
        process.exit(1);
    } finally {
        await queryRunner.release();
        await typeorm.destroy();
    }
}

createSchema();
