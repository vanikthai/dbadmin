// 📄 File: models/APP6/meeting.js

import { getDB } from "../../config/database.js";
import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP6;

class Meeting {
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
  async list(databaseOrDb = DEFAULT_DB, program) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
      SELECT
        u.id_unit,
        u.unit,
        u.in_meeting,
        u.program_code,

        m.meeting_id,
        m.chairman,
        m.officer,
        m.sender,
        m.meeting_status,
        m.created_at

      FROM unit u

      LEFT JOIN meeting m
        ON u.id_unit = m.unit_id
        AND u.program_code = m.program_code

      WHERE u.program_code = ?
        AND u.in_meeting = 1

      ORDER BY u.id_unit ASC
      `,
        [program.program_code],
      );

      return rows.map((r) => ({
        ...r,

        // ✅ ส่งข้อมูลแล้วหรือยัง
        submitted: !!r.meeting_id,

        chairman: this.safeParse(r.chairman),
        officer: this.safeParse(r.officer),
        sender: this.safeParse(r.sender),
      }));
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 🔍 FIND BY ID
  async findById(databaseOrDb = DEFAULT_DB, meeting_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT *
        FROM meeting
        WHERE meeting_id = ?
        `,
        [meeting_id],
      );

      if (!rows.length) return null;

      return {
        ...rows[0],
        chairman: this.safeParse(rows[0].chairman),
        officer: this.safeParse(rows[0].officer),
        sender: this.safeParse(rows[0].sender),
      };
    } finally {
      if (conn.release) conn.release();
    }
  }
  // ➕ ADD NEW OR UPDATE
  async addNew(databaseOrDb = DEFAULT_DB, data, program) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [result] = await conn.query(
        `
      INSERT INTO meeting
      (
        unit_id,
        program_code,
        chairman,
        officer,
        sender,
        meeting_status
      )
      VALUES (?, ?, ?, ?, ?, ?)

      ON DUPLICATE KEY UPDATE
        chairman = VALUES(chairman),
        officer = VALUES(officer),
        sender = VALUES(sender),
        meeting_status = VALUES(meeting_status)
      `,
        [
          data.unit_id,
          program.program_code,
          JSON.stringify(data.chairman || {}),
          JSON.stringify(data.officer || {}),
          JSON.stringify(data.sender || {}),
          data.meeting_status || "waiting",
        ],
      );

      return result.insertId;
    } finally {
      if (conn.release) conn.release();
    }
  }
  // ✏️ UPDATE
  async update(databaseOrDb = DEFAULT_DB, meeting_id, data) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.query(
        `
        UPDATE meeting
        SET
          unit_id = ?,
          chairman = ?,
          officer = ?,
          sender = ?,
          meeting_status = ?
        WHERE meeting_id = ?
        `,
        [
          data.unit_id,
          JSON.stringify(data.chairman || {}),
          JSON.stringify(data.officer || {}),
          JSON.stringify(data.sender || {}),
          data.meeting_status || "waiting",
          meeting_id,
        ],
      );
    } finally {
      if (conn.release) conn.release();
    }
  }
  // ❌ DELETE
  async delete(databaseOrDb = DEFAULT_DB, meeting_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.query(
        `
        DELETE FROM meeting
        WHERE meeting_id = ?
        `,
        [meeting_id],
      );
    } finally {
      if (conn.release) conn.release();
    }
  }
  // 🔄 RESET ALL DATA BY PROGRAM CODE
  async resetByProgramCode(databaseOrDb = DEFAULT_DB, program) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [result] = await conn.query(
        `
      DELETE FROM meeting
      WHERE program_code = ?
      `,
        [program.program_code],
      );

      return {
        success: true,
        affectedRows: result.affectedRows,
      };
    } finally {
      if (conn.release) conn.release();
    }
  }
}

export default new Meeting();
