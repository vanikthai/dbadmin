/**
 * ==========================================================
 * 📄 File: database/schema/OCR/category.js
 * ==========================================================
 *
 * Program: OCR
 * Responsibility:
 * - Create category table in specific database (idempotent)
 * - Scoped for OCR Program
 *
 * ==========================================================
 */

import { getDB } from "../../../config/database.js";
import { notify } from "../../../core/notifier.js";

/**
 * Initialize category table in specific database
 * @param {string} databaseName
 */
export async function initCategorySchema(databaseName) {
    if (!databaseName || typeof databaseName !== "string") {
        throw new Error("Database name is required");
    }

    const pool = getDB();
    const connection = await pool.getConnection();

    try {
        await connection.query(`USE \`${databaseName}\``);

        /**
         * ------------------------------------------------
         * Create Table
         * ------------------------------------------------
         */
        await connection.query(`
            CREATE TABLE IF NOT EXISTS category (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,

                program_code VARCHAR(100) NOT NULL,

                category VARCHAR(200) NOT NULL,

                status TINYINT NOT NULL DEFAULT 1,

                created_at BIGINT NOT NULL DEFAULT (UNIX_TIMESTAMP())
            );
        `);

        /**
         * ------------------------------------------------
         * 🆕 program_code
         * ------------------------------------------------
         */
        const [programCodeCol] = await connection.query(`
            SHOW COLUMNS FROM category LIKE 'program_code';
        `);

        if (programCodeCol.length === 0) {
            await connection.query(`
                ALTER TABLE category
                ADD COLUMN program_code VARCHAR(100) NOT NULL;
            `);

            notify({
                type: "info",
                code: "CATEGORY_SCHEMA_PROGRAM_CODE_ADDED",
                message: `program_code column added to category in ${databaseName}`,
                target: "all",
            });
        }

        /**
         * ------------------------------------------------
         * 🆕 status
         * ------------------------------------------------
         */
        const [statusCol] = await connection.query(`
            SHOW COLUMNS FROM category LIKE 'status';
        `);

        if (statusCol.length === 0) {
            await connection.query(`
                ALTER TABLE category
                ADD COLUMN status TINYINT NOT NULL DEFAULT 1;
            `);

            notify({
                type: "info",
                code: "CATEGORY_SCHEMA_STATUS_ADDED",
                message: `status column added to category in ${databaseName}`,
                target: "all",
            });
        }

        /**
         * ------------------------------------------------
         * 🆕 created_at
         * ------------------------------------------------
         */
        const [createdAtCol] = await connection.query(`
            SHOW COLUMNS FROM category LIKE 'created_at';
        `);

        if (createdAtCol.length === 0) {
            await connection.query(`
                ALTER TABLE category
                ADD COLUMN created_at BIGINT NOT NULL DEFAULT (UNIX_TIMESTAMP());
            `);

            notify({
                type: "info",
                code: "CATEGORY_SCHEMA_CREATED_AT_ADDED",
                message: `created_at column added to category in ${databaseName}`,
                target: "all",
            });
        }

        /**
         * ------------------------------------------------
         * Indexes
         * ------------------------------------------------
         */

        await connection
            .query(
                `
            CREATE INDEX idx_category_program_code
            ON category(program_code);
        `,
            )
            .catch(() => {});

        await connection
            .query(
                `
            CREATE INDEX idx_category_name
            ON category(category);
        `,
            )
            .catch(() => {});

        await connection
            .query(
                `
            CREATE INDEX idx_category_status
            ON category(status);
        `,
            )
            .catch(() => {});

        /**
         * ------------------------------------------------
         * Ready
         * ------------------------------------------------
         */
        notify({
            type: "success",
            code: "CATEGORY_SCHEMA_READY",
            message: `category table ready in ${databaseName}`,
            target: "all",
        });

        return true;
    } catch (err) {
        notify({
            type: "error",
            code: "CATEGORY_SCHEMA_FAILED",
            message: err.message,
            target: "all",
        });

        throw err;
    } finally {
        connection.release();
    }
}
