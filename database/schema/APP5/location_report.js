/**
 * 📄 File: database/schema/APP5/location_report.js
 * Program: APP5
 */

import { getDB } from "../../../config/database.js";
import { notify } from "../../../core/notifier.js";

export async function initLocationReportSchema(databaseName) {
  // =========================================
  // VALIDATE
  // =========================================
  if (!databaseName || typeof databaseName !== "string") {
    throw new Error("Database name is required");
  }

  // =========================================
  // DB
  // =========================================
  const pool = getDB();

  const connection = await pool.getConnection();

  try {
    // =======================================
    // USE DATABASE
    // =======================================
    await connection.query(`USE \`${databaseName}\``);

    // =======================================
    // CREATE TABLE
    // =======================================
    await connection.query(`
      CREATE TABLE IF NOT EXISTS location_reports (

        report_id INT AUTO_INCREMENT PRIMARY KEY,
        
        checkpoint_id INT NULL,

        location_id INT NOT NULL,

        report_date DATE NOT NULL,

        namepoint VARCHAR(50) NOT NULL,

        village_id INT NULL,

        subdistrict_id INT NULL,
        district_id INT NULL,
        province_id INT NULL,

        description JSON NULL,

        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

        UNIQUE KEY uniq_location_report (
          location_id,
          report_date
        ),

        INDEX idx_location (location_id),
        INDEX idx_report_date (report_date),

        INDEX idx_village (village_id),
        INDEX idx_subdistrict (subdistrict_id),
        INDEX idx_district (district_id),
        INDEX idx_province (province_id)

      );
    `);

    // =======================================
    // NOTIFY SUCCESS
    // =======================================
    notify({
      type: "success",

      code: "APP5_SCHEMA_LOCATION_REPORT_READY",

      message: `APP5.location_reports ready in ${databaseName}`,

      target: "all",
    });

    return true;
  } catch (err) {
    // =======================================
    // NOTIFY ERROR
    // =======================================
    notify({
      type: "error",

      code: "APP5_SCHEMA_LOCATION_REPORT_FAILED",

      message: err.message,

      target: "all",
    });

    throw err;
  } finally {
    // =======================================
    // RELEASE
    // =======================================
    connection.release();
  }
}
