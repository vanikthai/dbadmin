/**
 * 📄 File: database/schema/APP5/location.js
 * Program: APP5
 */

import { getDB } from "../../../config/database.js";
import { notify } from "../../../core/notifier.js";

export async function initLocationSchema(databaseName) {
  if (!databaseName || typeof databaseName !== "string") {
    throw new Error("Database name is required");
  }

  const pool = getDB();
  const connection = await pool.getConnection();

  try {
    await connection.query(`USE \`${databaseName}\``);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS locations (
        location_id INT AUTO_INCREMENT PRIMARY KEY,

        namepoint VARCHAR(50) NOT NULL,
        checkpoint_id INT NULL,
        village_id INT NULL,

        subdistrict_id INT NULL,
        district_id INT NULL,
        province_id INT NULL,

        latitude DECIMAL(10,8) NULL,
        longitude DECIMAL(11,8) NULL,

        image_path VARCHAR(255) NULL,

        description JSON NULL,

        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

        UNIQUE KEY uniq_namepoint (namepoint),

        INDEX idx_geo (latitude, longitude),
        INDEX idx_subdistrict (subdistrict_id),
        INDEX idx_district (district_id),
        INDEX idx_province (province_id)
      );
    `);

    notify({
      type: "success",
      code: "APP5_SCHEMA_LOCATION_READY",
      message: `APP5.locations ready in ${databaseName}`,
      target: "all",
    });

    return true;
  } catch (err) {
    notify({
      type: "error",
      code: "APP5_SCHEMA_LOCATION_FAILED",
      message: err.message,
      target: "all",
    });

    throw err;
  } finally {
    connection.release();
  }
}
