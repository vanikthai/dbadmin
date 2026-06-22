import { getDB } from "../../config/database.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP4;

class ScheduleTimeline {
  async resolveConnection(databaseOrDb = DEFAULT_DB) {
    let conn;

    if (typeof databaseOrDb === "string") {
      if (!/^[a-zA-Z0-9_]+$/.test(databaseOrDb)) {
        throw new Error("Invalid database name");
      }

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

  safeParse(value) {
    if (!value) return null;

    if (typeof value === "object") return value;

    try {
      return JSON.parse(value);
    } catch {
      return null;
    }
  }

  normalize(row) {
    return {
      ...row,
      chairpersons: this.safeParse(row.chairpersons),
      participants: this.safeParse(row.participants),
      responsible_departments: this.safeParse(row.responsible_departments),
      related_departments: this.safeParse(row.related_departments),
    };
  }

  // 📋 ดูทั้งหมด
  async list(databaseOrDb = DEFAULT_DB, program) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT *
        FROM daily_schedule
        WHERE program_code = ?
        ORDER BY schedule_date ASC, schedule_time ASC
        `,
        [program.program_code],
      );

      return rows.map((r) => this.normalize(r));
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 📅 ตารางประจำวัน
  async getDaily(databaseOrDb = DEFAULT_DB, date, program) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT *
        FROM daily_schedule
        WHERE schedule_date = ?
        AND program_code = ?
        ORDER BY schedule_time ASC
        `,
        [date, program.program_code],
      );

      return rows.map((r) => this.normalize(r));
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 📆 ตารางช่วงวันที่
  async getRange(databaseOrDb = DEFAULT_DB, startDate, endDate, program) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT *
        FROM daily_schedule
        WHERE schedule_date BETWEEN ? AND ?
        AND program_code = ?
        ORDER BY schedule_date ASC, schedule_time ASC
        `,
        [startDate, endDate, program.program_code],
      );

      return rows.map((r) => this.normalize(r));
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 🔍 ค้นหากิจกรรม
  async searchActivity(databaseOrDb = DEFAULT_DB, keyword, program) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT *
        FROM daily_schedule
        WHERE activity LIKE ?
        AND program_code = ?
        ORDER BY schedule_date ASC, schedule_time ASC
        `,
        [`%${keyword}%`, program.program_code],
      );

      return rows.map((r) => this.normalize(r));
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 🏢 ค้นหาตามหน่วยงาน
  async findByUnit(databaseOrDb = DEFAULT_DB, unitId, program) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT *
        FROM daily_schedule
        WHERE id_unit = ?
        AND program_code = ?
        ORDER BY schedule_date ASC, schedule_time ASC
        `,
        [unitId, program.program_code],
      );

      return rows.map((r) => this.normalize(r));
    } finally {
      if (conn.release) conn.release();
    }
  }
}

export default new ScheduleTimeline();
