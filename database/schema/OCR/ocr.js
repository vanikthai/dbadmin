/**
 * ==========================================================
 * 📄 File: database/schema/OCR/ocr.js
 * ==========================================================
 *
 * Function Index
 *
 * 1. initOCRSchema(databaseName)
 *
 * Responsibility:
 * - Create ocr table
 * - Create indexes
 * - Notify schema status
 *
 * ==========================================================
 */

import { getDB } from "../../../config/database.js";
import { notify } from "../../../core/notifier.js";

/**
 * Initialize OCR table
 * @param {string} databaseName
 */
export async function initOCRSchema(databaseName) {
    if (!databaseName || typeof databaseName !== "string") {
        throw new Error("Database name is required");
    }

    const pool = getDB();
    const connection = await pool.getConnection();

    try {
        await connection.query(`USE \`${databaseName}\``);

        /**
         * ==========================================================
         * Create Table
         * ==========================================================
         */

        await connection.query(`

      CREATE TABLE IF NOT EXISTS ocr (

        id BIGINT AUTO_INCREMENT PRIMARY KEY,

        program_code VARCHAR(100)
          NOT NULL
          DEFAULT 'OCR',

        room_id BIGINT NOT NULL,

        user_id BIGINT NOT NULL,

        money_type_id BIGINT NULL,

        category_id BIGINT NULL,

        expense_date DATE NULL,

        expense_time TIME NULL,

        bank VARCHAR(100) NULL,

        amount DECIMAL(12,2)
          NOT NULL
          DEFAULT 0,

        attachment_path VARCHAR(500) NULL,

        metadata JSON NULL,

        created_at BIGINT NOT NULL
          DEFAULT (UNIX_TIMESTAMP())

      ) ENGINE=InnoDB;

    `);

        /**
         * ==========================================================
         * Indexes
         * ==========================================================
         */

        await connection
            .query(
                `
        CREATE INDEX idx_ocr_program
        ON ocr(program_code);
      `,
            )
            .catch(() => {});

        await connection
            .query(
                `
        CREATE INDEX idx_ocr_room
        ON ocr(room_id);
      `,
            )
            .catch(() => {});

        await connection
            .query(
                `
        CREATE INDEX idx_ocr_user
        ON ocr(user_id);
      `,
            )
            .catch(() => {});

        await connection
            .query(
                `
        CREATE INDEX idx_ocr_money_type
        ON ocr(money_type_id);
      `,
            )
            .catch(() => {});

        await connection
            .query(
                `
        CREATE INDEX idx_ocr_category
        ON ocr(category_id);
      `,
            )
            .catch(() => {});

        await connection
            .query(
                `
        CREATE INDEX idx_ocr_date
        ON ocr(expense_date);
      `,
            )
            .catch(() => {});

        await connection
            .query(
                `
        CREATE INDEX idx_ocr_bank
        ON ocr(bank);
      `,
            )
            .catch(() => {});

        /**
         * ==========================================================
         * Ready
         * ==========================================================
         */

        notify({
            type: "success",
            code: "JS5_SCHEMA_OCR_READY",
            message: `OCR.ocr ready in ${databaseName}`,
            target: "all",
        });

        return true;
    } catch (err) {
        notify({
            type: "error",
            code: "JS5_SCHEMA_OCR_FAILED",
            message: err.message,
            target: "all",
        });

        throw err;
    } finally {
        connection.release();
    }
}
