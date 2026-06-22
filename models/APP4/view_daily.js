// models/APP4/view_daily.js

import { getDB } from "../../config/database.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP4;

class ViewDaily {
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

  // 📋 VIEW DAILY SCHEDULE
  async view(databaseOrDb = DEFAULT_DB, id_unit, program) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `SELECT *
FROM daily_schedule
WHERE id_unit = ?
AND program_code = ?
AND schedule_date >= DATE(NOW() - INTERVAL 7 HOUR)
ORDER BY schedule_date ASC, schedule_time ASC`,
        [id_unit, program.program_code],
      );

      return rows.map((r) => ({
        ...r,
        chairpersons: this.safeParse(r.chairpersons),
        participants: this.safeParse(r.participants),
        responsible_departments: this.safeParse(r.responsible_departments),
        related_departments: this.safeParse(r.related_departments),
      }));
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 📅 GET UNIQUE SCHEDULE DATES (FOR COMBOBOX)
  async getScheduleDates(databaseOrDb = DEFAULT_DB, id_unit, program) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
      SELECT DISTINCT schedule_date
      FROM daily_schedule
      WHERE id_unit = ?
      AND program_code = ?
      AND schedule_date >= DATE(NOW() - INTERVAL 3 DAY)
      ORDER BY schedule_date ASC
      `,
        [id_unit, program.program_code],
      );

      return rows.map((r) => {
        let dateStr = r.schedule_date;

        // รองรับกรณี mysql2 คืน Date object
        if (dateStr instanceof Date) {
          const y = dateStr.getFullYear();
          const m = String(dateStr.getMonth() + 1).padStart(2, "0");
          const d = String(dateStr.getDate()).padStart(2, "0");
          dateStr = `${y}-${m}-${d}`;
        }

        const [year, month, day] = dateStr.split("-");

        return {
          value: `${year}-${month}-${day}`,
          label: `${day}/${month}/${year}`,
        };
      });
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 📋 VIEW SCHEDULE BY DATE (FROM COMBOBOX)
  async viewByDate(databaseOrDb = DEFAULT_DB, id_unit, program, schedule_date) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      if (!schedule_date) {
        return [];
      }

      console.log("🔎 schedule_date received from client:", schedule_date);

      const [rows] = await conn.query(
        `
      SELECT *
      FROM daily_schedule
      WHERE id_unit = ?
      AND program_code = ?
      AND  schedule_date = DATE(?)
      ORDER BY schedule_date ASC, schedule_time ASC
      `,
        [id_unit, program.program_code, schedule_date],
      );

      console.log("📊 rows found:", rows.length);

      return rows.map((r) => ({
        ...r,
        chairpersons: this.safeParse(r.chairpersons),
        participants: this.safeParse(r.participants),
        responsible_departments: this.safeParse(r.responsible_departments),
        related_departments: this.safeParse(r.related_departments),
      }));
    } finally {
      if (conn.release) conn.release();
    }
  }
}

export default new ViewDaily();
