/**
 * 📄 File: models/OCR/category.js
 * Program: OCR
 * Database: MySQL (Dynamic per databaseName or req.db)
 */

import { getDB } from "../../config/database.js";
import { notify } from "../../core/notifier.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP7;

class Category {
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
                FROM category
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
    // 🔍 Find by Name
    // ───────────────────────────────

    async findByName(databaseOrDb = DEFAULT_DB, category, program = null) {
        const conn = await this.resolveConnection(databaseOrDb);

        try {
            const programCode = program?.program_code;

            if (!programCode) {
                throw new Error("Program code is required");
            }

            const [rows] = await conn.query(
                `
                SELECT *
                FROM category
                WHERE category = ?
                AND program_code = ?
                LIMIT 1
                `,
                [category, programCode],
            );

            return rows[0] || null;
        } finally {
            conn.release();
        }
    }

    // ───────────────────────────────
    // 📋 Get All Categories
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
                FROM category
                WHERE program_code = ?
                ORDER BY id ASC
                `,
                [programCode],
            );

            return rows;
        } finally {
            conn.release();
        }
    }

    // ───────────────────────────────
    // ➕ Create Category
    // ───────────────────────────────

    async addCategory(databaseOrDb = DEFAULT_DB, category, program = null) {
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
                FROM category
                WHERE category = ?
                AND program_code = ?
                LIMIT 1
                `,
                [category, programCode],
            );

            if (exists.length) {
                throw new Error("Category already exists.");
            }

            const [result] = await conn.query(
                `
                INSERT INTO category
                (
                    program_code,
                    category
                )
                VALUES
                (?, ?)
                `,
                [programCode, category],
            );

            await conn.commit();

            notify({
                type: "success",
                code: "CATEGORY_CREATED",
                message: `Category created id=${result.insertId}`,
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
    // 🔧 Update Category
    // ───────────────────────────────

    async updateCategory(databaseOrDb = DEFAULT_DB, id, category) {
        const conn = await this.resolveConnection(databaseOrDb);

        try {
            await conn.beginTransaction();

            const [result] = await conn.query(
                `
                UPDATE category
                SET category = ?
                WHERE id = ?
                `,
                [category, id],
            );

            if (result.affectedRows === 0) {
                throw new Error("Category not found.");
            }

            await conn.commit();

            notify({
                type: "warning",
                code: "CATEGORY_UPDATED",
                message: `Category updated id=${id}`,
                data: {
                    id,
                },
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
    // 🗑 Delete Category
    // ───────────────────────────────

    async deleteCategory(databaseOrDb = DEFAULT_DB, id) {
        const conn = await this.resolveConnection(databaseOrDb);

        try {
            const [result] = await conn.query(
                `
                DELETE
                FROM category
                WHERE id = ?
                `,
                [id],
            );

            if (result.affectedRows === 0) {
                throw new Error("Category not found.");
            }

            notify({
                type: "error",
                code: "CATEGORY_DELETED",
                message: `Category deleted id=${id}`,
                target: "all",
            });

            return true;
        } finally {
            conn.release();
        }
    }
}

export default new Category();
