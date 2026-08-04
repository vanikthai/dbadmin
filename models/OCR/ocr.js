/**
 * ==========================================================
 * 📄 File: models/OCR/ocr.js
 * ==========================================================
 *
 * Function Index
 *
 * 1. resolveConnection(databaseOrDb)
 * 2. addOCR(databaseOrDb, payload, program)
 * 3. findById(databaseOrDb, id)
 * 4. getLastOCR(databaseOrDb, program)
 * 5. deleteOCR(databaseOrDb, id)
 *
 * ==========================================================
 */

import { getDB } from "../../config/database.js";
import { notify } from "../../core/notifier.js";
import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP7;

class OCR {
    /**
     * ==========================================================
     * Resolve database connection
     * รองรับ
     * 1. databaseName (string)
     * 2. req.db (mysql pool จาก middleware)
     * ==========================================================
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
    // ➕ Create OCR
    // ───────────────────────────────

    async addOCR(databaseOrDb = DEFAULT_DB, payload = {}, program = null) {
        const conn = await this.resolveConnection(databaseOrDb);

        // console.log("=================================");
        // console.log("📦 addOCR() PAYLOAD");
        // console.dir(payload, { depth: null });

        // console.log("money_type_id :", payload.money_type_id);
        // console.log("category_id   :", payload.category_id);
        // console.log("=================================");

        try {
            await conn.beginTransaction();

            const programCode = program?.program_code || "OCR";

            const metadata =
                payload.metadata && typeof payload.metadata === "object"
                    ? JSON.stringify(payload.metadata)
                    : payload.metadata || null;

            // ======================================================
            // ตรวจสอบข้อมูลซ้ำ
            // program_code + user_id + expense_date + expense_time
            // ======================================================

            const [[exists]] = await conn.query(
                `
      SELECT id
      FROM ocr
      WHERE program_code = ?
        AND user_id = ?
        AND expense_date = ?
        AND expense_time = ?
      LIMIT 1
      `,
                [programCode, payload.user_id, payload.expense_date || null, payload.expense_time || null],
            );

            if (exists) {
                throw new Error("OCR record already exists.");
            }

            // ======================================================
            // INSERT
            // ======================================================

            const [result] = await conn.query(
                `
      INSERT INTO ocr
      (
        program_code,
        room_id,
        user_id,
        money_type_id,
        category_id,
        expense_date,
        expense_time,
        bank,
        amount,
        attachment_path,
        metadata
      )
      VALUES
      (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
                [
                    programCode,
                    payload.room_id,
                    payload.user_id,
                    payload.money_type_id || null,
                    payload.category_id || null,
                    payload.expense_date || null,
                    payload.expense_time || null,
                    payload.bank || null,
                    payload.amount || 0,
                    payload.attachment_path || null,
                    metadata,
                ],
            );

            await conn.commit();

            notify({
                type: "success",
                code: "OCR_CREATED",
                message: `OCR created id=${result.insertId}`,
                data: {
                    id: result.insertId,
                },
                target: "all",
            });

            const [rows] = await conn.query(
                `
      SELECT *
      FROM ocr
      WHERE id = ?
      `,
                [result.insertId],
            );

            return rows[0] || null;
        } catch (err) {
            await conn.rollback();
            throw err;
        } finally {
            conn.release();
        }
    }
    // ───────────────────────────────
    // 🔍 Find By Id
    // ───────────────────────────────

    async findById(databaseOrDb = DEFAULT_DB, id) {
        const conn = await this.resolveConnection(databaseOrDb);

        try {
            const [rows] = await conn.query(
                `
        SELECT *
        FROM ocr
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
    // 📋 OCR List (Pagination)
    // ───────────────────────────────

    async getOCRList(databaseOrDb = DEFAULT_DB, program = null, room_id, page = 1, limit = 10) {
        const conn = await this.resolveConnection(databaseOrDb);

        try {
            const programCode = program?.program_code;

            if (!programCode) {
                throw new Error("Program code is required");
            }

            room_id = Number(room_id);

            if (!room_id) {
                throw new Error("Room ID is required");
            }

            page = Number(page) || 1;
            limit = Number(limit) || 10;

            const offset = (page - 1) * limit;

            const [rows] = await conn.query(
                `
            SELECT *
            FROM ocr
            WHERE program_code = ?
              AND room_id = ?
            ORDER BY id DESC
            LIMIT ? OFFSET ?
            `,
                [programCode, room_id, limit, offset],
            );

            const [[total]] = await conn.query(
                `
            SELECT COUNT(*) AS total
            FROM ocr
            WHERE program_code = ?
              AND room_id = ?
            `,
                [programCode, room_id],
            );

            return {
                page,
                limit,
                total: total.total,
                totalPages: Math.ceil(total.total / limit),
                rows,
            };
        } finally {
            conn.release();
        }
    }

    // ───────────────────────────────
    // 🗑 Delete OCR
    // ───────────────────────────────

    async deleteOCR(databaseOrDb = DEFAULT_DB, id) {
        const conn = await this.resolveConnection(databaseOrDb);

        try {
            const [result] = await conn.query(
                `
        DELETE
        FROM ocr
        WHERE id = ?
        `,
                [id],
            );

            if (result.affectedRows === 0) {
                throw new Error("ไม่พบข้อมูล OCR");
            }

            notify({
                type: "warning",
                code: "OCR_DELETED",
                message: `OCR deleted id=${id}`,
                target: "all",
            });

            return true;
        } finally {
            conn.release();
        }
    }
}

export default new OCR();
