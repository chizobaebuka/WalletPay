import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1712345678901 implements MigrationInterface {
    name = 'InitialSchema1712345678901'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Enums - Idempotent creation
        await queryRunner.query(`
            DO $$ BEGIN
                IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'users_status_enum') THEN
                    CREATE TYPE "users_status_enum" AS ENUM('pending', 'active', 'suspended');
                END IF;
                IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'transactions_type_enum') THEN
                    CREATE TYPE "transactions_type_enum" AS ENUM('credit', 'debit');
                END IF;
                IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'transactions_status_enum') THEN
                    CREATE TYPE "transactions_status_enum" AS ENUM('pending', 'success', 'failed');
                END IF;
                IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'orders_status_enum') THEN
                    CREATE TYPE "orders_status_enum" AS ENUM('pending', 'paid', 'shipped', 'delivered', 'cancelled');
                END IF;
            END $$;
        `);

        // Tables - Idempotent creation
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "email" character varying NOT NULL, "phone" character varying, "password_hash" character varying NOT NULL, "status" "users_status_enum" NOT NULL DEFAULT 'pending', "first_name" character varying, "last_name" character varying, "kyc_status" character varying, "bvn" character varying, CONSTRAINT "UQ_users_email" UNIQUE ("email"), CONSTRAINT "UQ_users_phone" UNIQUE ("phone"), CONSTRAINT "PK_users_id" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "roles" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "name" character varying NOT NULL, CONSTRAINT "UQ_roles_name" UNIQUE ("name"), CONSTRAINT "PK_roles_id" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "user_roles" ("usersId" uuid NOT NULL, "rolesId" uuid NOT NULL, CONSTRAINT "PK_user_roles" PRIMARY KEY ("usersId", "rolesId"))`);
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "refresh_tokens" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "token" character varying NOT NULL, "expired_at" TIMESTAMP NOT NULL, "user_id" uuid NOT NULL, CONSTRAINT "PK_refresh_tokens_id" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "wallets" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "balance" numeric(20,2) NOT NULL DEFAULT '0', "ledger_balance" numeric(20,2) NOT NULL DEFAULT '0', "user_id" uuid NOT NULL, CONSTRAINT "UQ_wallets_user_id" UNIQUE ("user_id"), CONSTRAINT "PK_wallets_id" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "transactions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "wallet_id" uuid NOT NULL, "amount" numeric(20,2) NOT NULL, "type" "transactions_type_enum" NOT NULL, "status" "transactions_status_enum" NOT NULL DEFAULT 'pending', "reference" character varying NOT NULL, "narration" character varying, CONSTRAINT "UQ_transactions_reference" UNIQUE ("reference"), CONSTRAINT "PK_transactions_id" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "products" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "name" character varying NOT NULL, "price" numeric(20,2) NOT NULL, "description" text, "stock_quantity" integer NOT NULL DEFAULT 0, CONSTRAINT "PK_products_id" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "orders" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "total_amount" numeric(20,2) NOT NULL, "status" "orders_status_enum" NOT NULL DEFAULT 'pending', "idempotency_key" character varying, CONSTRAINT "UQ_orders_idempotency_key" UNIQUE ("idempotency_key"), CONSTRAINT "PK_orders_id" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "order_items" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "order_id" uuid NOT NULL, "product_id" uuid NOT NULL, "quantity" integer NOT NULL, "unit_price" numeric(20,2) NOT NULL, CONSTRAINT "PK_order_items_id" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "notifications" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "title" character varying NOT NULL, "message" text NOT NULL, "read_status" boolean NOT NULL DEFAULT false, CONSTRAINT "PK_notifications_id" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "paystack_payment_logs" ("id" SERIAL NOT NULL, "reference" character varying NOT NULL, "response_data" jsonb NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_paystack_logs_reference" UNIQUE ("reference"), CONSTRAINT "PK_paystack_logs_id" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "paystack_payment_logs"`);
        await queryRunner.query(`DROP TABLE "notifications"`);
        await queryRunner.query(`DROP TABLE "order_items"`);
        await queryRunner.query(`DROP TABLE "orders"`);
        await queryRunner.query(`DROP TABLE "products"`);
        await queryRunner.query(`DROP TABLE "transactions"`);
        await queryRunner.query(`DROP TABLE "wallets"`);
        await queryRunner.query(`DROP TABLE "refresh_tokens"`);
        await queryRunner.query(`DROP TABLE "user_roles"`);
        await queryRunner.query(`DROP TABLE "roles"`);
        await queryRunner.query(`DROP TABLE "users"`);
        await queryRunner.query(`DROP TYPE "orders_status_enum"`);
        await queryRunner.query(`DROP TYPE "transactions_status_enum"`);
        await queryRunner.query(`DROP TYPE "transactions_type_enum"`);
        await queryRunner.query(`DROP TYPE "users_status_enum"`);
    }
}
