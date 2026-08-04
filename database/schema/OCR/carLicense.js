/**
 * ==========================================================
 * 📄 File: database/schema/OCR/carLicense.js
 * ==========================================================
 *
 * Program: OCR
 * Responsibility:
 * - Create car_license table in specific database (idempotent)
 * - Scoped for OCR Program
 *
 * ==========================================================
 */

import { getDB } from "../../../config/database.js";
import { notify } from "../../../core/notifier.js";

/**
 * Initialize car_license table in specific database
 * @param {string} databaseName
 */
export async function initCarLicenseSchema(databaseName) {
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
            CREATE TABLE IF NOT EXISTS car_license (
                car_id BIGINT AUTO_INCREMENT PRIMARY KEY,

                program_code VARCHAR(100) NOT NULL,

                room_id BIGINT NULL,
                user_id BIGINT NOT NULL,

                plate_no VARCHAR(20) NOT NULL,
                province VARCHAR(100) NOT NULL,

                register_date DATE NULL,
                expire_date DATE NULL,

                metadata JSON NULL,

                status TINYINT NOT NULL DEFAULT 1,

                created_at BIGINT NOT NULL DEFAULT (UNIX_TIMESTAMP()),
                updated_at BIGINT NULL
            );
        `);

        /**
         * ------------------------------------------------
         * 🆕 room_id
         * ------------------------------------------------
         */
        const [roomIdCol] = await connection.query(`
            SHOW COLUMNS FROM car_license LIKE 'room_id';
        `);

        if (roomIdCol.length === 0) {
            await connection.query(`
                ALTER TABLE car_license
                ADD COLUMN room_id BIGINT NULL;
            `);

            notify({
                type: "info",
                code: "CAR_LICENSE_SCHEMA_ROOM_ID_ADDED",
                message: `room_id column added to car_license in ${databaseName}`,
                target: "all",
            });
        }

        /**
         * ------------------------------------------------
         * 🆕 user_id
         * ------------------------------------------------
         */
        const [userIdCol] = await connection.query(`
            SHOW COLUMNS FROM car_license LIKE 'user_id';
        `);

        if (userIdCol.length === 0) {
            await connection.query(`
                ALTER TABLE car_license
                ADD COLUMN user_id BIGINT NOT NULL;
            `);

            notify({
                type: "info",
                code: "CAR_LICENSE_SCHEMA_USER_ID_ADDED",
                message: `user_id column added to car_license in ${databaseName}`,
                target: "all",
            });
        }

        /**
         * ------------------------------------------------
         * 🆕 plate_no
         * ------------------------------------------------
         */
        const [plateCol] = await connection.query(`
            SHOW COLUMNS FROM car_license LIKE 'plate_no';
        `);

        if (plateCol.length === 0) {
            await connection.query(`
                ALTER TABLE car_license
                ADD COLUMN plate_no VARCHAR(20) NOT NULL;
            `);

            notify({
                type: "info",
                code: "CAR_LICENSE_SCHEMA_PLATE_NO_ADDED",
                message: `plate_no column added to car_license in ${databaseName}`,
                target: "all",
            });
        }

        /**
         * ------------------------------------------------
         * 🆕 province
         * ------------------------------------------------
         */
        const [provinceCol] = await connection.query(`
            SHOW COLUMNS FROM car_license LIKE 'province';
        `);

        if (provinceCol.length === 0) {
            await connection.query(`
                ALTER TABLE car_license
                ADD COLUMN province VARCHAR(100) NOT NULL;
            `);

            notify({
                type: "info",
                code: "CAR_LICENSE_SCHEMA_PROVINCE_ADDED",
                message: `province column added to car_license in ${databaseName}`,
                target: "all",
            });
        }

        /**
         * ------------------------------------------------
         * 🆕 register_date
         * ------------------------------------------------
         */
        const [registerDateCol] = await connection.query(`
            SHOW COLUMNS FROM car_license LIKE 'register_date';
        `);

        if (registerDateCol.length === 0) {
            await connection.query(`
                ALTER TABLE car_license
                ADD COLUMN register_date DATE NULL;
            `);
        }

        /**
         * ------------------------------------------------
         * 🆕 expire_date
         * ------------------------------------------------
         */
        const [expireDateCol] = await connection.query(`
            SHOW COLUMNS FROM car_license LIKE 'expire_date';
        `);

        if (expireDateCol.length === 0) {
            await connection.query(`
                ALTER TABLE car_license
                ADD COLUMN expire_date DATE NULL;
            `);
        }

        /**
         * ------------------------------------------------
         * 🆕 metadata
         * ------------------------------------------------
         */
        const [metadataCol] = await connection.query(`
            SHOW COLUMNS FROM car_license LIKE 'metadata';
        `);

        if (metadataCol.length === 0) {
            await connection.query(`
                ALTER TABLE car_license
                ADD COLUMN metadata JSON NULL;
            `);
        }

        /**
         * ------------------------------------------------
         * 🆕 updated_at
         * ------------------------------------------------
         */
        const [updatedAtCol] = await connection.query(`
            SHOW COLUMNS FROM car_license LIKE 'updated_at';
        `);

        if (updatedAtCol.length === 0) {
            await connection.query(`
                ALTER TABLE car_license
                ADD COLUMN updated_at BIGINT NULL;
            `);
        }

        /**
         * ------------------------------------------------
         * Indexes
         * ------------------------------------------------
         */

        await connection
            .query(
                `
            CREATE INDEX idx_car_license_program_code
            ON car_license(program_code);
        `,
            )
            .catch(() => {});

        await connection
            .query(
                `
            CREATE INDEX idx_car_license_plate_no
            ON car_license(plate_no);
        `,
            )
            .catch(() => {});

        await connection
            .query(
                `
            CREATE INDEX idx_car_license_province
            ON car_license(province);
        `,
            )
            .catch(() => {});

        await connection
            .query(
                `
            CREATE INDEX idx_car_license_room_id
            ON car_license(room_id);
        `,
            )
            .catch(() => {});

        await connection
            .query(
                `
            CREATE INDEX idx_car_license_user_id
            ON car_license(user_id);
        `,
            )
            .catch(() => {});

        await connection
            .query(
                `
            CREATE INDEX idx_car_license_status
            ON car_license(status);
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
            code: "CAR_LICENSE_SCHEMA_READY",
            message: `car_license table ready in ${databaseName}`,
            target: "all",
        });

        return true;
    } catch (err) {
        notify({
            type: "error",
            code: "CAR_LICENSE_SCHEMA_FAILED",
            message: err.message,
            target: "all",
        });

        throw err;
    } finally {
        connection.release();
    }
}
