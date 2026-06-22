/**
 * 📄 File: database/schema/APP4/scheduleTemplates.js
 * Program: APP4
 *
 * Responsibility:
 * - Create schedule_templates table for recurring schedule
 * - Used to generate daily_schedule automatically
 */

import { getDB } from "../../../config/database.js";
import { notify } from "../../../core/notifier.js";

/**
 * Initialize schedule_templates table
 * @param {string} databaseName
 */
export async function initScheduleTemplatesSchema(databaseName) {

  if (!databaseName || typeof databaseName !== "string") {
    throw new Error("Database name is required");
  }

  const pool = getDB();
  const connection = await pool.getConnection();

  if (!connection) {
    throw new Error("Database connection failed");
  }

  try {

    // select database
    await connection.query(`USE \`${databaseName}\``);

    /**
     * Create main table
     */
    await connection.query(`
      CREATE TABLE IF NOT EXISTS schedule_templates (

        template_id INT AUTO_INCREMENT PRIMARY KEY,

        id_unit INT NOT NULL,

        activity TEXT NOT NULL,

        schedule_time TIME NOT NULL,
        move_time TIME NOT NULL,

        recurrence_type ENUM(
          'once',
          'daily',
          'weekly',
          'monthly'
        ) DEFAULT 'once',

        weekday INT NULL,
        start_date DATE NULL,
        end_date DATE NULL,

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

        status VARCHAR(50) DEFAULT 'active',

        program_code VARCHAR(100) NULL,
        created_at BIGINT NOT NULL DEFAULT (UNIX_TIMESTAMP())

      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    /**
     * Support legacy table that doesn't have program_code
     */
    const [programCol] = await connection.query(`
      SHOW COLUMNS FROM schedule_templates LIKE 'program_code'
    `);

    if (programCol.length === 0) {

      await connection.query(`
        ALTER TABLE schedule_templates
        ADD COLUMN program_code VARCHAR(100) NULL
      `);

      notify({
        type: "info",
        code: "APP4_SCHEMA_TEMPLATE_PROGRAM_CODE_ADDED",
        message: `program_code column added to schedule_templates in ${databaseName}`,
        target: "all",
      });

    }

    /**
     * Create indexes
     */

    await connection.query(`
      CREATE INDEX idx_template_unit
      ON schedule_templates(id_unit)
    `).catch(() => {});

    await connection.query(`
      CREATE INDEX idx_template_recurrence
      ON schedule_templates(recurrence_type)
    `).catch(() => {});

    await connection.query(`
      CREATE INDEX idx_template_start
      ON schedule_templates(start_date)
    `).catch(() => {});

    await connection.query(`
      CREATE INDEX idx_template_status
      ON schedule_templates(status)
    `).catch(() => {});

    /**
     * Composite index (important for schedule generator)
     */
    await connection.query(`
      CREATE INDEX idx_template_generate
      ON schedule_templates(status, recurrence_type, start_date)
    `).catch(() => {});

    notify({
      type: "success",
      code: "APP4_SCHEMA_TEMPLATE_READY",
      message: `APP4.schedule_templates ready in ${databaseName}`,
      target: "all",
    });

    return true;

  } catch (err) {

    notify({
      type: "error",
      code: "APP4_SCHEMA_TEMPLATE_FAILED",
      message: err.message,
      target: "all",
    });

    throw err;

  } finally {

    connection.release();

  }

}