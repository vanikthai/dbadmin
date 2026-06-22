/**
 * 📄 File: database/schema/APP4/dailySchedule.js
 * Program: APP4
 * Responsibility:
 *  - Create daily_schedule table in specific database (idempotent)
 *  - Scoped for APP4 program
 */

import { getDB } from "../../../config/database.js";
import { notify } from "../../../core/notifier.js";

/**
 * Initialize daily_schedule table in specific database
 * @param {string} databaseName
 */
export async function initDailyScheduleSchema(databaseName) {
  if (!databaseName || typeof databaseName !== "string") {
    throw new Error("Database name is required");
  }

  const pool = getDB();
  const connection = await pool.getConnection();

  try {
    // select database
    await connection.query(`USE \`${databaseName}\``);

    // create table
    await connection.query(`
  CREATE TABLE IF NOT EXISTS daily_schedule (
    daily_id INT AUTO_INCREMENT PRIMARY KEY,
    id_unit INT NOT NULL,

    schedule_date DATE NOT NULL,
    schedule_time TIME NOT NULL,
    move_time TIME NOT NULL,

    activity TEXT NOT NULL,

    chairpersons JSON NULL,
    participants JSON NULL,

    location VARCHAR(255) NULL,
    location_lat DECIMAL(10,8) NULL,
    location_lng DECIMAL(11,8) NULL,
    google_map_url TEXT NULL,

    dress_code VARCHAR(255) NULL,

    responsible_departments JSON NULL,
    related_departments JSON NULL,

    remark TEXT NULL,
    sender JSON NULL,
    status VARCHAR(50) DEFAULT 'pending',

    program_code VARCHAR(100) NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_schedule_date (schedule_date),
    INDEX idx_schedule_time (schedule_time),
    INDEX idx_schedule_status (status),
    INDEX idx_schedule_lookup (id_unit, program_code, schedule_date)
  );
`);

    /**
     * 🆕 รองรับ table เก่าที่ยังไม่มี program_code
     */
    const [programCol] = await connection.query(`
      SHOW COLUMNS FROM daily_schedule LIKE 'program_code';
    `);

    if (programCol.length === 0) {
      await connection.query(`
        ALTER TABLE daily_schedule
        ADD COLUMN program_code VARCHAR(100) NULL;
      `);

      notify({
        type: "info",
        code: "APP4_SCHEMA_DAILY_PROGRAM_CODE_ADDED",
        message: `program_code column added to daily_schedule in ${databaseName}`,
        target: "all",
      });
    }

    /**
     * 🆕 รองรับ table เก่าที่ยังไม่มี sender
     */
    const [senderCol] = await connection.query(`
  SHOW COLUMNS FROM daily_schedule LIKE 'sender';
`);

    if (senderCol.length === 0) {
      await connection.query(`
    ALTER TABLE daily_schedule
    ADD COLUMN sender JSON NULL;
  `);

      notify({
        type: "info",
        code: "APP4_SCHEMA_DAILY_SENDER_ADDED",
        message: `sender column added to daily_schedule in ${databaseName}`,
        target: "all",
      });
    }

    // indexes
    await connection
      .query(
        `
      CREATE INDEX idx_daily_date
      ON daily_schedule(schedule_date);
    `,
      )
      .catch(() => {});

    await connection
      .query(
        `
      CREATE INDEX idx_daily_time
      ON daily_schedule(schedule_time);
    `,
      )
      .catch(() => {});

    await connection
      .query(
        `
      CREATE INDEX idx_daily_status
      ON daily_schedule(status);
    `,
      )
      .catch(() => {});

    notify({
      type: "success",
      code: "APP4_SCHEMA_DAILY_READY",
      message: `APP4.daily_schedule ready in ${databaseName}`,
      target: "all",
    });

    return true;
  } catch (err) {
    notify({
      type: "error",
      code: "APP4_SCHEMA_DAILY_FAILED",
      message: err.message,
      target: "all",
    });

    throw err;
  } finally {
    connection.release();
  }
}
