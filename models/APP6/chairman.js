// models/APP6/chairman.js

import { getDB } from "../../config/database.js";
import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP6;

class Chairman {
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
      FROM chairman
      WHERE unit_id = ?
      AND program_code = ?
      ORDER BY chairman_id DESC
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
        FROM chairman
        WHERE unit_id = ?
        AND program_code = ?
        ORDER BY chairman_id DESC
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
  async findById(databaseOrDb = DEFAULT_DB, chairman_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT *
        FROM chairman
        WHERE chairman_id = ?
        `,
        [chairman_id],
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
  async findByName(databaseOrDb = DEFAULT_DB, unit_id, chairman) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
      SELECT *
      FROM chairman
      WHERE unit_id = ?
      AND chairman LIKE ?
      ORDER BY chairman_id DESC
      `,
        [unit_id, `%${chairman}%`],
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
  async findByUnitAndName(databaseOrDb = DEFAULT_DB, unit_id, chairman) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT *
        FROM chairman
        WHERE unit_id = ?
        AND chairman = ?
        LIMIT 1
        `,
        [unit_id, chairman],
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
        INSERT INTO chairman
        (
          unit_id,
          chairman,
          description,
          program_code
        )
        VALUES (?, ?, ?, ?)
        `,
        [data.unit_id, data.chairman, JSON.stringify(data.description || {}), program.program_code],
      );

      return result.insertId;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // ✏️ UPDATE
  async update(databaseOrDb = DEFAULT_DB, chairman_id, data) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.query(
        `
        UPDATE chairman
        SET
          unit_id = ?,
          chairman = ?,
          description = ?
        WHERE chairman_id = ?
        `,
        [data.unit_id, data.chairman, JSON.stringify(data.description || {}), chairman_id],
      );
    } finally {
      if (conn.release) conn.release();
    }
  }

  // ❌ DELETE
  async delete(databaseOrDb = DEFAULT_DB, chairman_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.query(
        `
        DELETE FROM chairman
        WHERE chairman_id = ?
        `,
        [chairman_id],
      );
    } finally {
      if (conn.release) conn.release();
    }
  }
}

export default new Chairman();
