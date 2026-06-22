/**
 * 📄 File: database/schema/APP4/dailyScheduleChairpersons.js
 * Program: APP4
 * Responsibility:
 * - Create daily_schedule_chairpersons table in specific database (idempotent)
 * - Scoped for APP4 program
 */

import { getDB } from "../../../config/database.js";
import { notify } from "../../../core/notifier.js";

/**
 * Initialize daily_schedule_chairpersons table in specific database
 * @param {string} databaseName
 */
export async function initDailyScheduleChairpersonsSchema(databaseName) {

  if (!databaseName || typeof databaseName !== "string") {
    throw new Error("Database name is required");
  }

  // validate database name
  const validDB = /^[a-zA-Z0-9_]+$/;
  if (!validDB.test(databaseName)) {
    throw new Error("Invalid database name");
  }

  const pool = getDB();
  const connection = await pool.getConnection();

  try {

    // select database
    await connection.query(`USE \`${databaseName}\``);

    /**
     * Create table (clean schema without daily_id)
     */
    await connection.query(`
      CREATE TABLE IF NOT EXISTS daily_schedule_chairpersons (
        id_chairpersons INT AUTO_INCREMENT PRIMARY KEY,
        chairpersons JSON NOT NULL,
        program_code VARCHAR(100) NOT NULL
      );
    `);

    /**
     * รองรับ table เก่าที่ยังไม่มี program_code
     */
    const [programCodeColumn] = await connection.query(`
      SHOW COLUMNS FROM daily_schedule_chairpersons LIKE 'program_code';
    `);

    if (programCodeColumn.length === 0) {

      await connection.query(`
        ALTER TABLE daily_schedule_chairpersons
        ADD COLUMN program_code VARCHAR(100) NOT NULL;
      `);

      notify({
        type: "info",
        code: "APP4_SCHEMA_DAILY_CHAIRPERSONS_PROGRAM_CODE_ADDED",
        message: `program_code column added to daily_schedule_chairpersons in ${databaseName}`,
        target: "all",
      });

    }

    /**
     * ตรวจสอบ index ก่อนสร้าง
     */
    const [indexCheck] = await connection.query(`
      SHOW INDEX FROM daily_schedule_chairpersons 
      WHERE Key_name = 'idx_dsc_program_code';
    `);

    if (indexCheck.length === 0) {

      await connection.query(`
        CREATE INDEX idx_dsc_program_code
        ON daily_schedule_chairpersons(program_code);
      `);

    }

    notify({
      type: "success",
      code: "APP4_SCHEMA_DAILY_CHAIRPERSONS_READY",
      message: `APP4.daily_schedule_chairpersons ready in ${databaseName}`,
      target: "all",
    });

    return true;

  } catch (err) {

    notify({
      type: "error",
      code: "APP4_SCHEMA_DAILY_CHAIRPERSONS_FAILED",
      message: err.message,
      target: "all",
    });

    throw err;

  } finally {

    connection.release();

  }

}