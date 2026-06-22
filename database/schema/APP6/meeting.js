/**
 * 📄 File: database/schema/APP6/meeting.js
 * Program: APP6
 */

import { getDB } from "../../../config/database.js";
import { notify } from "../../../core/notifier.js";

export async function initMeetingSchema(databaseName) {
  if (!databaseName || typeof databaseName !== "string") {
    throw new Error("Database name is required");
  }

  const pool = getDB();
  const connection = await pool.getConnection();

  try {
    await connection.query(`USE \`${databaseName}\``);

    await connection.query(`
  CREATE TABLE IF NOT EXISTS meeting (
    meeting_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    unit_id INT UNSIGNED NOT NULL,
    program_code VARCHAR(100) NOT NULL,

    chairman JSON NOT NULL,
    officer JSON NOT NULL,
    sender JSON NOT NULL,

    meeting_status VARCHAR(50) DEFAULT 'waiting',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY uk_program_unit (program_code, unit_id),

    INDEX idx_unit (unit_id),
    INDEX idx_program_code (program_code),
    INDEX idx_status (meeting_status)
  );
`);

    notify({
      type: "success",
      code: "APP6_SCHEMA_MEETING_READY",
      message: `APP6.meeting ready in ${databaseName}`,
      target: "all",
    });

    return true;
  } catch (err) {
    notify({
      type: "error",
      code: "APP6_SCHEMA_MEETING_FAILED",
      message: err.message,
      target: "all",
    });

    throw err;
  } finally {
    connection.release();
  }
}
