/**
 * ==========================================================
 * 📄 File: models/OCR/report.js
 * ==========================================================
 *
 * Function Index
 *
 * 1. resolveConnection(databaseOrDb)
 * 2. getSummary(databaseOrDb, program, filters)
 *
 * ==========================================================
 */

import { getDB } from "../../config/database.js";
import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP7;

class Report {
    /**
     * ==========================================================
     * Resolve database connection
     * ==========================================================
     */
    async resolveConnection(databaseOrDb = DEFAULT_DB) {
        let conn;

        if (typeof databaseOrDb === "string") {
            if (!/^[a-zA-Z0-9_]+$/.test(databaseOrDb)) {
                throw new Error("Invalid database name");
            }

            const pool = getDB();
            conn = await pool.getConnection();

            await conn.query("USE ??", [databaseOrDb]);

            conn.__db_host = null;
        } else if (databaseOrDb && typeof databaseOrDb.getConnection === "function") {
            conn = await databaseOrDb.getConnection();
            conn.__db_host = databaseOrDb.config?.connectionConfig?.host || null;
        } else {
            throw new Error("Invalid database connection");
        }

        return conn;
    }

    // ───────────────────────────────
    // 📊 Summary
    // ───────────────────────────────

    async getSummary(databaseOrDb = DEFAULT_DB, program = null, options = {}) {
        const conn = await this.resolveConnection(databaseOrDb);

        try {
            const programCode = program?.program_code;

            if (!programCode) {
                throw new Error("Program code is required");
            }

            if (!options.room_id) {
                throw new Error("Room id is required");
            }

            const where = [];
            const params = [];

            where.push("program_code = ?");
            params.push(programCode);

            where.push("room_id = ?");
            params.push(options.room_id);

            if (options.year) {
                where.push("YEAR(expense_date) = ?");
                params.push(options.year);
            }

            if (options.month) {
                where.push("MONTH(expense_date) = ?");
                params.push(options.month);
            }

            const sql = `
            SELECT
                COUNT(*) AS total_records,

                COALESCE(
                    SUM(
                        CASE
                            WHEN money_type_id = 1
                            THEN amount
                            ELSE 0
                        END
                    ),
                    0
                ) AS income,

                COALESCE(
                    SUM(
                        CASE
                            WHEN money_type_id = 2
                            THEN amount
                            ELSE 0
                        END
                    ),
                    0
                ) AS expense

            FROM ocr

            WHERE ${where.join(" AND ")}
        `;

            const [[row]] = await conn.query(sql, params);

            const income = Number(row.income);
            const expense = Number(row.expense);

            return {
                room_id: Number(options.room_id),

                year: options.year || null,

                month: options.month || null,

                total_records: Number(row.total_records),

                income,

                expense,

                balance: income - expense,
            };
        } finally {
            conn.release();
        }
    }

    // ───────────────────────────────
    // 📅 Monthly Report
    // รายละเอียดค่าใช้จ่ายรายเดือน
    // ───────────────────────────────

    async getMonthly(databaseOrDb = DEFAULT_DB, program = null, options = {}) {
        const conn = await this.resolveConnection(databaseOrDb);

        try {
            const programCode = program?.program_code;

            if (!programCode) {
                throw new Error("Program code is required");
            }

            if (!options.room_id) {
                throw new Error("Room id is required");
            }

            if (!options.year) {
                throw new Error("Year is required");
            }

            if (!options.month) {
                throw new Error("Month is required");
            }

            const sql = `
                    SELECT
                        o.id,
                        o.expense_date,
                        o.expense_time,
                        o.bank,
                        o.amount,
                        o.money_type_id,
                        c.category

                    FROM ocr o

                    LEFT JOIN category c
                        ON c.id = o.category_id

                    WHERE
                        o.program_code = ?
                        AND o.room_id = ?
                        AND YEAR(o.expense_date) = ?
                        AND MONTH(o.expense_date) = ?

                    ORDER BY
                        o.expense_date ASC,
                        o.expense_time ASC,
                        o.id ASC
                `;

            const [rows] = await conn.query(sql, [programCode, options.room_id, options.year, options.month]);

            return {
                room_id: Number(options.room_id),

                year: Number(options.year),

                month: Number(options.month),

                total_records: rows.length,

                rows,
            };
        } finally {
            conn.release();
        }
    }

    // ───────────────────────────────
    // 📈 Yearly Report
    // สรุปยอดรายเดือนทั้งปี
    // ───────────────────────────────

    async getYearly(databaseOrDb = DEFAULT_DB, program = null, options = {}) {
        const conn = await this.resolveConnection(databaseOrDb);

        try {
            const programCode = program?.program_code;

            if (!programCode) {
                throw new Error("Program code is required");
            }

            if (!options.room_id) {
                throw new Error("Room id is required");
            }

            if (!options.year) {
                throw new Error("Year is required");
            }

            const sql = `
            SELECT

                MONTH(expense_date) AS month,

                COUNT(*) AS total_records,

                COALESCE(
                    SUM(
                        CASE
                            WHEN money_type_id = 1
                            THEN amount
                            ELSE 0
                        END
                    ),
                    0
                ) AS income,

                COALESCE(
                    SUM(
                        CASE
                            WHEN money_type_id = 2
                            THEN amount
                            ELSE 0
                        END
                    ),
                    0
                ) AS expense

            FROM ocr

            WHERE
                program_code = ?
                AND room_id = ?
                AND YEAR(expense_date) = ?

            GROUP BY
                MONTH(expense_date)

            ORDER BY
                MONTH(expense_date)
        `;

            const [rows] = await conn.query(sql, [programCode, options.room_id, options.year]);

            return {
                room_id: Number(options.room_id),
                year: Number(options.year),
                rows,
            };
        } finally {
            conn.release();
        }
    }
}

export default new Report();
