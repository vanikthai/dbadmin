/**
 * 📄 File: database/schema/APP6/chairman.js
 * Program: APP6
 */

import { getDB } from "../../../config/database.js";
import { notify } from "../../../core/notifier.js";

export async function initChairmanSchema(databaseName) {
  if (!databaseName || typeof databaseName !== "string") {
    throw new Error("Database name is required");
  }

  const pool = getDB();
  const connection = await pool.getConnection();

  try {
    await connection.query(`USE \`${databaseName}\``);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS chairman (
        chairman_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

        unit_id INT UNSIGNED NOT NULL,

        chairman VARCHAR(100) NOT NULL,

        description JSON NOT NULL,

        program_code VARCHAR(100) NOT NULL,

        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

        UNIQUE KEY uniq_unit_chairman (unit_id, chairman),

        INDEX idx_unit (unit_id),
        INDEX idx_program_code (program_code)
      );
    `);

    notify({
      type: "success",
      code: "APP6_SCHEMA_CHAIRMAN_READY",
      message: `APP6.chairman ready in ${databaseName}`,
      target: "all",
    });

    return true;
  } catch (err) {
    notify({
      type: "error",
      code: "APP6_SCHEMA_CHAIRMAN_FAILED",
      message: err.message,
      target: "all",
    });

    throw err;
  } finally {
    connection.release();
  }
}
