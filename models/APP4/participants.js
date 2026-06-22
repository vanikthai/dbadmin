import { getDB } from "../../config/database.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP4;

class Participants {
  async resolveConnection(databaseOrDb = DEFAULT_DB) {
    let conn;

    if (typeof databaseOrDb === "string") {
      const pool = getDB();
      conn = await pool.getConnection();
      await conn.query("USE ??", [databaseOrDb]);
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
    if (!value) return [];

    if (typeof value === "object") return value;

    try {
      return JSON.parse(value);
    } catch (err) {
      console.error("JSON parse error:", value);
      return [];
    }
  }

  // 📋 LIST
  async list(databaseOrDb = DEFAULT_DB, program) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(`SELECT * FROM daily_schedule_participants WHERE program_code = ?`, [
        program.program_code,
      ]);

      return rows.map((r) => ({
        ...r,
        participants: this.safeParse(r.participants),
      }));
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 🔍 FIND BY ID
  async findById(databaseOrDb = DEFAULT_DB, id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `SELECT * FROM daily_schedule_participants
         WHERE id_participants = ?`,
        [id],
      );

      if (!rows.length) return null;

      return {
        ...rows[0],
        participants: this.safeParse(rows[0].participants),
      };
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 🔍 FIND BY NAME
  async findByName(databaseOrDb = DEFAULT_DB, name) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `SELECT * FROM daily_schedule_participants
         WHERE participants LIKE ?`,
        [`%${name}%`],
      );

      return rows.map((r) => ({
        ...r,
        participants: this.safeParse(r.participants),
      }));
    } finally {
      if (conn.release) conn.release();
    }
  }

  // ➕ ADD NEW
  async addNew(databaseOrDb = DEFAULT_DB, participants, program) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [result] = await conn.query(
        `INSERT INTO daily_schedule_participants
        (participants, program_code)
        VALUES (?, ?)`,
        [JSON.stringify(participants), program.program_code],
      );

      return result.insertId;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // ✏️ UPDATE
  async update(databaseOrDb = DEFAULT_DB, id, participants) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.query(
        `UPDATE daily_schedule_participants
         SET participants = ?
         WHERE id_participants = ?`,
        [JSON.stringify(participants), id],
      );
    } finally {
      if (conn.release) conn.release();
    }
  }

  // ❌ DELETE
  async delete(databaseOrDb = DEFAULT_DB, id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.query(
        `DELETE FROM daily_schedule_participants
         WHERE id_participants = ?`,
        [id],
      );
    } finally {
      if (conn.release) conn.release();
    }
  }
}

export default new Participants();
