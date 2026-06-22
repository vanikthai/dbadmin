/**
 * 📄 File: database/schema/APP4/responsibleDepartmentsReport.js
 * Program: APP4
 * Responsibility:
 * - Create responsible_departments_report table (idempotent)
 * - Used for reporting related units from daily_schedule
 * - Supports multi-program (APP4, APP5, ...)
 */

import { getDB } from "../../../config/database.js";
import { notify } from "../../../core/notifier.js";

/**
 * Initialize responsible_departments_report table
 * @param {string} databaseName
 */
export async function initResponsibleDepartmentsReportSchema(databaseName) {

  if (!databaseName || typeof databaseName !== "string") {
    throw new Error("Database name is required");
  }

  const validDB = /^[a-zA-Z0-9_]+$/;
  if (!validDB.test(databaseName)) {
    throw new Error("Invalid database name");
  }

  const pool = getDB();
  const connection = await pool.getConnection();

  try {

    await connection.query(`USE \`${databaseName}\``);

    /**
     * Create table
     */
   await connection.query(`
  CREATE TABLE IF NOT EXISTS responsible_departments_report (
    id INT AUTO_INCREMENT PRIMARY KEY,
    daily_id INT NOT NULL,
    id_unit INT NOT NULL,
    schedule_date DATE NOT NULL,
    program_code VARCHAR(100) NULL,
    status VARCHAR(50) DEFAULT 'pending',
    created_at BIGINT NULL
  );
`);

    /**
     * Remove old column department_id if exists
     */
    const [oldColumn] = await connection.query(`
      SHOW COLUMNS FROM responsible_departments_report LIKE 'department_id';
    `);

    if (oldColumn.length > 0) {

      await connection.query(`
        ALTER TABLE responsible_departments_report
        DROP COLUMN department_id;
      `);

      notify({
        type: "info",
        code: "APP4_SCHEMA_RESPONSIBLE_DEPT_REPORT_DEPARTMENT_REMOVED",
        message: `department_id column removed from responsible_departments_report in ${databaseName}`,
        target: "all",
      });

    }

    /**
     * Ensure created_at exists
     */
    const [createdAtColumn] = await connection.query(`
      SHOW COLUMNS FROM responsible_departments_report LIKE 'created_at';
    `);

    if (createdAtColumn.length === 0) {

      await connection.query(`
        ALTER TABLE responsible_departments_report
        ADD COLUMN created_at BIGINT NULL;
      `);

      notify({
        type: "info",
        code: "APP4_SCHEMA_RESPONSIBLE_DEPT_REPORT_CREATED_AT_ADDED",
        message: `created_at column added to responsible_departments_report in ${databaseName}`,
        target: "all",
      });

    }

    /**
     * Ensure program_code exists
     */
    const [programCodeColumn] = await connection.query(`
      SHOW COLUMNS FROM responsible_departments_report LIKE 'program_code';
    `);

    if (programCodeColumn.length === 0) {

      await connection.query(`
        ALTER TABLE responsible_departments_report
        ADD COLUMN program_code VARCHAR(100) NULL;
      `);

      notify({
        type: "info",
        code: "APP4_SCHEMA_RESPONSIBLE_DEPT_REPORT_PROGRAM_CODE_ADDED",
        message: `program_code column added to responsible_departments_report in ${databaseName}`,
        target: "all",
      });

    }

    /**
     * index daily_id
     */
    const [dailyIndex] = await connection.query(`
      SHOW INDEX FROM responsible_departments_report 
      WHERE Key_name = 'idx_rdr_daily_id';
    `);

    if (dailyIndex.length === 0) {

      await connection.query(`
        CREATE INDEX idx_rdr_daily_id
        ON responsible_departments_report(daily_id);
      `);

    }

    /**
     * index unit + schedule_date
     */
    const [unitDateIndex] = await connection.query(`
      SHOW INDEX FROM responsible_departments_report 
      WHERE Key_name = 'idx_rdr_unit_date';
    `);

    if (unitDateIndex.length === 0) {

      await connection.query(`
        CREATE INDEX idx_rdr_unit_date
        ON responsible_departments_report(id_unit, schedule_date);
      `);

    }

    /**
     * index schedule_date
     */
    const [dateIndex] = await connection.query(`
      SHOW INDEX FROM responsible_departments_report 
      WHERE Key_name = 'idx_rdr_schedule_date';
    `);

    if (dateIndex.length === 0) {

      await connection.query(`
        CREATE INDEX idx_rdr_schedule_date
        ON responsible_departments_report(schedule_date);
      `);

    }

    /**
     * index program_code
     */
    const [programIndex] = await connection.query(`
      SHOW INDEX FROM responsible_departments_report 
      WHERE Key_name = 'idx_rdr_program_code';
    `);

    if (programIndex.length === 0) {

      await connection.query(`
        CREATE INDEX idx_rdr_program_code
        ON responsible_departments_report(program_code);
      `);

    }

    /**
     * unique constraint (prevent duplicate per program)
     */
    const [uniqueIndex] = await connection.query(`
      SHOW INDEX FROM responsible_departments_report 
      WHERE Key_name = 'uniq_daily_unit_program';
    `);

    if (uniqueIndex.length === 0) {

      await connection.query(`
        ALTER TABLE responsible_departments_report
        ADD UNIQUE KEY uniq_daily_unit_program (daily_id, id_unit, program_code);
      `);

    }

    notify({
      type: "success",
      code: "APP4_SCHEMA_RESPONSIBLE_DEPT_REPORT_READY",
      message: `responsible_departments_report ready in ${databaseName}`,
      target: "all",
    });

    return true;

  } catch (err) {

    notify({
      type: "error",
      code: "APP4_SCHEMA_RESPONSIBLE_DEPT_REPORT_FAILED",
      message: err.message,
      target: "all",
    });

    throw err;

  } finally {

    connection.release();

  }

}