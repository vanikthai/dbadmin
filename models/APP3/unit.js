/**
 * 📄 File: models/APP3/unit.js
 * Program: APP3
 * Database: MySQL (Dynamic per databaseName or req.db)
 */

import { getDB } from "../../config/database.js";
import { notify } from "../../core/notifier.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP3;

class Unit {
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
  // 🔍 Finders
  // ───────────────────────────────

  async findById(databaseOrDb = DEFAULT_DB, id_unit) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT id_unit, unit, in_meeting
        FROM unit
        WHERE id_unit = ?
        `,
        [id_unit],
      );

      return rows[0] || null;
    } finally {
      conn.release();
    }
  }
  // 🔍 Find by Name (Exact Match)

  async findByName(databaseOrDb = DEFAULT_DB, unit, program = null) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const programCode = program?.program_code;

      if (!programCode) {
        throw new Error("Program code is required");
      }

      const [rows] = await conn.query(
        `
      SELECT id_unit, unit, in_meeting, program_code
      FROM unit
      WHERE unit = ?
      AND program_code = ?
      LIMIT 1
      `,
        [unit, programCode],
      );

      return rows[0] || null;
    } finally {
      conn.release();
    }
  }

  // ───────────────────────────────
  // 📋 Get All Units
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
      SELECT id_unit, unit, in_meeting, program_code
      FROM unit
      WHERE program_code = ?
      ORDER BY unit ASC
      `,
        [programCode],
      );

      return rows;
    } finally {
      conn.release();
    }
  }

  // ───────────────────────────────
  // ➕ Create Unit
  // ───────────────────────────────

  async addUnit(databaseOrDb = DEFAULT_DB, unit, program = null) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.beginTransaction();

      // ✅ บังคับ program_code
      const programCode = program?.program_code;

      if (!programCode) {
        throw new Error("Program code is required");
      }

      // ✅ เช็คซ้ำภายใน program เดียวกัน
      const [existing] = await conn.query(
        `
       SELECT id_unit 
       FROM unit 
       WHERE unit = ? 
       AND program_code = ?
       LIMIT 1
       `,
        [unit, programCode],
      );

      if (existing.length) {
        throw new Error("Unit นี้มีอยู่แล้วในโปรแกรมนี้");
      }

      const [result] = await conn.query(
        `
       INSERT INTO unit
       (unit, in_meeting, program_code)
       VALUES (?, 1, ?)
       `,
        [unit, programCode],
      );

      await conn.commit();

      notify({
        type: "success",
        code: "UNIT_CREATED",
        message: `สร้างหน่วยงาน ${unit}`,
        data: { id_unit: result.insertId, program_code: programCode },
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
  // 🔧 Update Unit Name
  // ───────────────────────────────

  async updateUnit(databaseOrDb = DEFAULT_DB, id_unit, unit) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.beginTransaction();

      const [dup] = await conn.query(`SELECT id_unit FROM unit WHERE unit = ? AND id_unit != ? LIMIT 1`, [
        unit,
        id_unit,
      ]);

      if (dup.length) {
        throw new Error("Unit นี้ถูกใช้แล้ว");
      }

      const [result] = await conn.query(
        `
        UPDATE unit
        SET unit = ?
        WHERE id_unit = ?
        `,
        [unit, id_unit],
      );

      if (result.affectedRows === 0) {
        throw new Error("ไม่พบหน่วยงาน");
      }

      await conn.commit();

      notify({
        type: "warning",
        code: "UNIT_UPDATED",
        message: `แก้ไขหน่วยงาน id=${id_unit} → ${unit}`,
        data: { id_unit, unit },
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
  // 🔧 Update Meeting Status
  // ───────────────────────────────

  async updateMeetingStatus(databaseOrDb = DEFAULT_DB, id_unit, in_meeting) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [result] = await conn.query(
        `
        UPDATE unit
        SET in_meeting = ?
        WHERE id_unit = ?
        `,
        [in_meeting, id_unit],
      );

      if (result.affectedRows === 0) {
        throw new Error("ไม่พบหน่วยงาน");
      }

      notify({
        type: "warning",
        code: "UNIT_MEETING_UPDATED",
        message: `เปลี่ยนสถานะประชุม unit_id=${id_unit} → ${in_meeting}`,
        data: { id_unit, in_meeting },
        target: "all",
      });

      return true;
    } finally {
      conn.release();
    }
  }

  // ───────────────────────────────
  // 🗑 Delete Unit
  // ───────────────────────────────

  async deleteUnit(databaseOrDb = DEFAULT_DB, id_unit) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [result] = await conn.query(`DELETE FROM unit WHERE id_unit = ?`, [id_unit]);

      if (result.affectedRows === 0) {
        throw new Error("ไม่พบหน่วยงาน");
      }

      notify({
        type: "error",
        code: "UNIT_DELETED",
        message: `ลบหน่วยงาน id=${id_unit}`,
        target: "all",
      });

      return true;
    } finally {
      conn.release();
    }
  }
}

export default new Unit();
