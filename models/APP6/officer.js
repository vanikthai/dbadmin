// 📄 File: models/APP6/officer.js

import { getDB } from "../../config/database.js";
import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP6;

class Officer {
  async resolveConnection(databaseOrDb = DEFAULT_DB) {
    let conn;

    if (typeof databaseOrDb === "string") {
      const pool = getDB();

      conn = await pool.getConnection();

      // ✅ FORCE DEFAULT DB

      await conn.query("USE ??", [DEFAULT_DB]);
    } else if (databaseOrDb?.getConnection) {
      conn = await databaseOrDb.getConnection();
    } else if (databaseOrDb?.query) {
      conn = databaseOrDb;
    } else {
      throw new Error("Invalid database connection");
    }

    return conn;
  }

  // 🔧 SAFE JSON PARSE
  safeParse(value) {
    if (!value) return {};

    if (typeof value === "object") return value;

    try {
      return JSON.parse(value);
    } catch (err) {
      console.error("JSON parse error:", value);
      return {};
    }
  }

  // 📋 LIST
  async list(databaseOrDb = DEFAULT_DB, unit_id, program) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT *
        FROM officer
        WHERE unit_id = ?
        AND program_code = ?
        ORDER BY officer_id DESC
        `,
        [unit_id, program.program_code],
      );

      return rows.map((r) => ({
        ...r,
        description: this.safeParse(r.description),
      }));
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 📋 LIST BY UNIT
  async listByUnit(databaseOrDb = DEFAULT_DB, unit_id, program) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT *
        FROM officer
        WHERE unit_id = ?
        AND program_code = ?
        ORDER BY officer_id DESC
        `,
        [unit_id, program.program_code],
      );

      return rows.map((r) => ({
        ...r,
        description: this.safeParse(r.description),
      }));
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 🔍 FIND BY ID
  async findById(databaseOrDb = DEFAULT_DB, officer_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT *
        FROM officer
        WHERE officer_id = ?
        `,
        [officer_id],
      );

      if (!rows.length) return null;

      return {
        ...rows[0],
        description: this.safeParse(rows[0].description),
      };
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 🔍 FIND BY NAME
  async findByName(databaseOrDb = DEFAULT_DB, unit_id, officer) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT *
        FROM officer
        WHERE unit_id = ?
        AND officer LIKE ?
        ORDER BY officer_id DESC
        `,
        [unit_id, `%${officer}%`],
      );

      return rows.map((r) => ({
        ...r,
        description: this.safeParse(r.description),
      }));
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 🔍 FIND BY UNIT + NAME
  async findByUnitAndName(databaseOrDb = DEFAULT_DB, unit_id, officer) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT *
        FROM officer
        WHERE unit_id = ?
        AND officer = ?
        LIMIT 1
        `,
        [unit_id, officer],
      );

      if (!rows.length) return null;

      return {
        ...rows[0],
        description: this.safeParse(rows[0].description),
      };
    } finally {
      if (conn.release) conn.release();
    }
  }

  // ➕ ADD NEW
  async addNew(databaseOrDb = DEFAULT_DB, data, program) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [result] = await conn.query(
        `
        INSERT INTO officer
        (
          unit_id,
          officer,
          description,
          program_code
        )
        VALUES (?, ?, ?, ?)
        `,
        [data.unit_id, data.officer, JSON.stringify(data.description || {}), program.program_code],
      );

      return result.insertId;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // ✏️ UPDATE
  async update(databaseOrDb = DEFAULT_DB, officer_id, data) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.query(
        `
        UPDATE officer
        SET
          unit_id = ?,
          officer = ?,
          description = ?
        WHERE officer_id = ?
        `,
        [data.unit_id, data.officer, JSON.stringify(data.description || {}), officer_id],
      );
    } finally {
      if (conn.release) conn.release();
    }
  }

  // ❌ DELETE
  async delete(databaseOrDb = DEFAULT_DB, officer_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.query(
        `
        DELETE FROM officer
        WHERE officer_id = ?
        `,
        [officer_id],
      );
    } finally {
      if (conn.release) conn.release();
    }
  }
}

export default new Officer();
