import { getDB } from "../../config/database.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP4;

class ResponsibleDailyReport {
  // RESOLVE CONNECTION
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

  // SAFE JSON PARSE
  safeParse(value) {
    if (!value) return [];

    if (typeof value === "object") return value;

    try {
      return JSON.parse(value);
    } catch {
      return [];
    }
  }

  // LIST REPORT
  async list(databaseOrDb = DEFAULT_DB, params = {}) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const id_unit = Number(params.id_unit);
      const program_code = params.program_code || null;

      if (!id_unit) {
        throw new Error("id_unit is required");
      }

      const [rows] = await conn.query(
        `
      SELECT
        r.id,
        r.daily_id,
        r.id_unit,
        r.schedule_date,
        r.status,
        r.program_code,
        r.created_at,
        d.schedule_time,
        d.move_time,
        d.activity,
        d.location,
        d.dress_code,
        d.chairpersons,
        d.participants,
        d.responsible_departments,
        d.remark,
        d.sender

      FROM responsible_departments_report r
      LEFT JOIN daily_schedule d
      ON r.daily_id = d.daily_id

      WHERE r.id_unit = ?
      AND (? IS NULL OR r.program_code = ?)
      AND (
            r.status = 'daily'
            OR r.schedule_date = DATE(NOW() - INTERVAL 7 HOUR)
          )

      ORDER BY 
        r.schedule_date ASC,
        d.schedule_time ASC
      `,
        [id_unit, program_code, program_code],
      );

      return rows.map((r) => ({
        ...r,
        chairpersons: this.safeParse(r.chairpersons),
        participants: this.safeParse(r.participants),
      }));
    } catch (err) {
      console.error("❌ ResponsibleDailyReport.list error:", err);
      throw err;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 📅 GET UNIQUE SCHEDULE DATES (FOR FILTER)
  async getScheduleDates(databaseOrDb = DEFAULT_DB, params = {}) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const id_unit = Number(params.id_unit);
      const program_code = params.program_code || null;

      if (!id_unit) {
        throw new Error("id_unit is required");
      }
      const [rows] = await conn.query(
        `
      SELECT DISTINCT
        DATE(schedule_date) AS schedule_date
      FROM responsible_departments_report
      WHERE id_unit = ?
      AND (? IS NULL OR program_code = ?)
      AND schedule_date >= DATE(NOW() - INTERVAL 7 HOUR)
      ORDER BY schedule_date ASC
      `,
        [id_unit, program_code, program_code],
      );

      return rows.map((r) => {
        let dateStr = r.schedule_date;

        // รองรับ mysql2 ที่คืนค่าเป็น Date object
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
    } catch (err) {
      console.error("❌ ResponsibleDailyReport.getScheduleDates error:", err);
      throw err;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // LIST REPORT
  async list_Date(databaseOrDb = DEFAULT_DB, params = {}) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const id_unit = Number(params.id_unit);
      const program_code = params.program_code || null;
      const schedule_date = params.schedule_date || null;

      if (!id_unit) {
        throw new Error("id_unit is required");
      }

      const [rows] = await conn.query(
        `
      SELECT
        r.id,
        r.daily_id,
        r.id_unit,
        r.schedule_date,
        r.status,
        r.program_code,
        r.created_at,
        d.schedule_time,
        d.move_time,
        d.activity,
        d.location,
        d.dress_code,
        d.chairpersons,
        d.participants,
        d.responsible_departments,
        d.remark,
        d.sender

      FROM responsible_departments_report r
      LEFT JOIN daily_schedule d
        ON r.daily_id = d.daily_id

      WHERE r.id_unit = ?
      AND (? IS NULL OR r.program_code = ?)
      AND (? IS NULL OR DATE(r.schedule_date) = DATE(?))

      ORDER BY 
        r.schedule_date ASC,
        d.schedule_time ASC
      `,
        [id_unit, program_code, program_code, schedule_date, schedule_date],
      );

      return rows.map((r) => ({
        ...r,
        chairpersons: this.safeParse(r.chairpersons),
        participants: this.safeParse(r.participants),
        responsible_departments: this.safeParse(r.responsible_departments),
        remark: this.safeParse(r.remark),
      }));
    } catch (err) {
      console.error("❌ ResponsibleDailyReport.list_Date error:", err);
      throw err;
    } finally {
      if (conn.release) conn.release();
    }
  }
}

export default new ResponsibleDailyReport();
