/**
 * 📄 File: models/OCR/carLicense.js
 * Program: OCR
 * Database: MySQL (Dynamic per databaseName or req.db)
 */

import { getDB } from "../../config/database.js";
import { notify } from "../../core/notifier.js";
import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP7;

class CarLicense {
    /**
     * Resolve database connection
     * รองรับ
     * 1. databaseName
     * 2. req.db
     */
    async resolveConnection(databaseOrDb = DEFAULT_DB) {
        let conn;

        if (typeof databaseOrDb === "string") {
            const databaseName = databaseOrDb;

            if (!/^[a-zA-Z0-9_]+$/.test(databaseName)) {
                throw new Error("Invalid database name");
            }

            const pool = getDB();
            conn = await pool.getConnection();

            await conn.query("USE ??", [databaseName]);
        } else if (databaseOrDb && typeof databaseOrDb.getConnection === "function") {
            conn = await databaseOrDb.getConnection();
        } else {
            throw new Error("Invalid database connection");
        }

        return conn;
    }

    // ───────────────────────────────
    // 🔍 Find by ID
    // ───────────────────────────────

    async findById(databaseOrDb = DEFAULT_DB, id) {
        const conn = await this.resolveConnection(databaseOrDb);

        try {
            const [rows] = await conn.query(
                `
                SELECT *
                FROM car_license
                WHERE id = ?
                `,
                [id],
            );

            return rows[0] || null;
        } finally {
            conn.release();
        }
    }

    // ───────────────────────────────
    // 🔍 Find by Plate
    // ───────────────────────────────

    async findByPlate(databaseOrDb = DEFAULT_DB, plate_no, province, program = null) {
        const conn = await this.resolveConnection(databaseOrDb);

        try {
            const programCode = program?.program_code;

            if (!programCode) {
                throw new Error("Program code is required");
            }

            const [rows] = await conn.query(
                `
                SELECT *
                FROM car_license
                WHERE plate_no = ?
                AND province = ?
                AND program_code = ?
                LIMIT 1
                `,
                [plate_no, province, programCode],
            );

            return rows[0] || null;
        } finally {
            conn.release();
        }
    }

    // ───────────────────────────────
    // 📋 Get All
    // ───────────────────────────────

    async getAll(databaseOrDb = DEFAULT_DB, program = null) {
        const conn = await this.resolveConnection(databaseOrDb);

        try {
            const programCode = program?.program_code;

            if (!programCode) {
                throw new Error("Program code is required");
            }

            const [rows] = await conn.query(
                `
                SELECT *
                FROM car_license
                WHERE program_code = ?
                ORDER BY id DESC
                `,
                [programCode],
            );

            return rows;
        } finally {
            conn.release();
        }
    }

    // ───────────────────────────────
    // ➕ Create
    // ───────────────────────────────

    async addCarLicense(databaseOrDb = DEFAULT_DB, data, program = null) {
        const conn = await this.resolveConnection(databaseOrDb);

        try {
            await conn.beginTransaction();

            const programCode = program?.program_code;

            if (!programCode) {
                throw new Error("Program code is required");
            }

            const [exists] = await conn.query(
                `
                SELECT id
                FROM car_license
                WHERE plate_no = ?
                AND province = ?
                AND program_code = ?
                LIMIT 1
                `,
                [data.plate_no, data.province, programCode],
            );

            if (exists.length) {
                throw new Error("car already exists.");
            }

            const now = Math.floor(Date.now() / 1000);

            const [result] = await conn.query(
                `
                INSERT INTO car_license
                (
                    program_code,
                    room_id,
                    user_id,
                    plate_no,
                    province,
                    register_date,
                    expire_date,
                    metadata,
                    created_at,
                    updated_at
                )
                VALUES
                (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                `,
                [
                    programCode,
                    data.room_id,
                    data.user_id,
                    data.plate_no,
                    data.province,
                    data.register_date,
                    data.expire_date,
                    JSON.stringify(data.metadata || {}),
                    now,
                    now,
                ],
            );

            await conn.commit();

            notify({
                type: "success",
                code: "CAR_LICENSE_CREATED",
                message: `car License created id=${result.insertId}`,
                data: {
                    id: result.insertId,
                },
                target: "all",
            });

            return result.insertId;
        } catch (err) {
            await conn.rollback();
            throw err;
        } finally {
            conn.release();
        }
    }

    // ───────────────────────────────
    // 🔧 Update
    // ───────────────────────────────

    async updateCarLicense(databaseOrDb = DEFAULT_DB, id, data) {
        const conn = await this.resolveConnection(databaseOrDb);

        try {
            await conn.beginTransaction();

            const now = Math.floor(Date.now() / 1000);

            const [result] = await conn.query(
                `
                UPDATE car_license
                SET
                    plate_no = ?,
                    province = ?,
                    register_date = ?,
                    expire_date = ?,
                    metadata = ?,
                    updated_at = ?
                WHERE id = ?
                `,
                [
                    data.plate_no,
                    data.province,
                    data.register_date,
                    data.expire_date,
                    JSON.stringify(data.metadata || {}),
                    now,
                    id,
                ],
            );

            if (!result.affectedRows) {
                throw new Error("car License not found.");
            }

            await conn.commit();

            notify({
                type: "warning",
                code: "CAR_LICENSE_UPDATED",
                message: `car License updated id=${id}`,
                data: { id },
                target: "all",
            });

            return true;
        } catch (err) {
            await conn.rollback();
            throw err;
        } finally {
            conn.release();
        }
    }

    // ───────────────────────────────
    // 🗑 Delete
    // ───────────────────────────────

    async deleteCarLicense(databaseOrDb = DEFAULT_DB, id) {
        const conn = await this.resolveConnection(databaseOrDb);

        try {
            const [result] = await conn.query(
                `
                DELETE
                FROM car_license
                WHERE id = ?
                `,
                [id],
            );

            if (!result.affectedRows) {
                throw new Error("car License not found.");
            }

            notify({
                type: "error",
                code: "CAR_LICENSE_DELETED",
                message: `car License deleted id=${id}`,
                data: { id },
                target: "all",
            });

            return true;
        } finally {
            conn.release();
        }
    }
}

export default new CarLicense();
