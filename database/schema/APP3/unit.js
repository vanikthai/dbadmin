/**
 * 📄 File: database/schema/APP3/unit.js
 * Program: APP3
 * Responsibility:
 * - Create unit table in specific database (idempotent)
 * - Scoped for APP3 program
 */

import { getDB } from "../../../config/database.js";
import { notify } from "../../../core/notifier.js";

/**
 * Initialize unit table in specific database
 * @param {string} databaseName
 */
export async function initUnitSchema(databaseName) {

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

    // create unit table (เพิ่ม program_code สำหรับ table ใหม่)
    await connection.query(`
      CREATE TABLE IF NOT EXISTS unit (
        id_unit INT AUTO_INCREMENT PRIMARY KEY,
        unit VARCHAR(255) NOT NULL,
        in_meeting TINYINT(1) NOT NULL DEFAULT 1,
        program_code VARCHAR(100) NOT NULL
      );
    `);

    /**
     * 🆕 รองรับ table เก่าที่ยังไม่มี program_code
     */
    const [columns] = await connection.query(`
      SHOW COLUMNS FROM unit LIKE 'program_code';
    `);

    if (columns.length === 0) {
      await connection.query(`
        ALTER TABLE unit
        ADD COLUMN program_code VARCHAR(100) NULL;
      `);

      notify({
        type: "info",
        code: "APP3_SCHEMA_UNIT_PROGRAM_CODE_ADDED",
        message: `program_code column added to unit in ${databaseName}`,
        target: "all",
      });
    }

    // indexes
    await connection.query(`
      CREATE INDEX idx_unit_name
      ON unit(unit);
    `).catch(() => {});

    await connection.query(`
      CREATE INDEX idx_unit_in_meeting
      ON unit(in_meeting);
    `).catch(() => {});

    // 🆕 index สำหรับ program_code
    await connection.query(`
      CREATE INDEX idx_unit_program_code
      ON unit(program_code);
    `).catch(() => {});

    notify({
      type: "success",
      code: "APP3_SCHEMA_UNIT_READY",
      message: `APP3.unit ready in ${databaseName}`,
      target: "all",
    });

    return true;

  } catch (err) {

    notify({
      type: "error",
      code: "APP3_SCHEMA_UNIT_FAILED",
      message: err.message,
      target: "all",
    });

    throw err;

  } finally {

    connection.release();

  }
}