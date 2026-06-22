/**
 * 📄 File: database/schema/APP5/locationMaster.js
 * Program: APP5
 */

import { getDB } from "../../../config/database.js";
import { notify } from "../../../core/notifier.js";

export async function initLocationMasterSchema(databaseName) {
  if (!databaseName || typeof databaseName !== "string") {
    throw new Error("Database name is required");
  }

  const pool = getDB();
  const connection = await pool.getConnection();

  try {
    await connection.query(`USE \`${databaseName}\``);

    /**
     * 🟢 province
     */
    await connection.query(`
      CREATE TABLE IF NOT EXISTS provinces (
        province_id INT AUTO_INCREMENT PRIMARY KEY,
        province VARCHAR(150) NOT NULL,

        UNIQUE KEY uniq_province (province)
      );
    `);

    /**
     * 🟢 district
     */
    await connection.query(`
      CREATE TABLE IF NOT EXISTS districts (
        district_id INT AUTO_INCREMENT PRIMARY KEY,
        district VARCHAR(150) NOT NULL,
        province_id INT NOT NULL,

        INDEX idx_province_id (province_id),
        UNIQUE KEY uniq_district (district, province_id)
      );
    `);

    /**
     * 🟢 subdistrict
     */
    await connection.query(`
      CREATE TABLE IF NOT EXISTS subdistricts (
        subdistrict_id INT AUTO_INCREMENT PRIMARY KEY,
        subdistrict VARCHAR(150) NOT NULL,
        district_id INT NOT NULL,

        INDEX idx_district_id (district_id),
        UNIQUE KEY uniq_subdistrict (subdistrict, district_id)
      );
    `);

    /**
     * 🟢 village
     */
    await connection.query(`
      CREATE TABLE IF NOT EXISTS villages (
        village_id INT AUTO_INCREMENT PRIMARY KEY,
        village VARCHAR(150) NOT NULL,
        subdistrict_id INT NOT NULL,
        description JSON NULL,
        INDEX idx_subdistrict_id (subdistrict_id),

        UNIQUE KEY uniq_village (village, subdistrict_id)
      );
    `);
    /**
     * 🟢 checkpoint
     */
    await connection.query(`
      CREATE TABLE IF NOT EXISTS checkpoints (
        checkpoint_id INT AUTO_INCREMENT PRIMARY KEY,
        checkpoint VARCHAR(150) NOT NULL,

        UNIQUE KEY uniq_checkpoint (checkpoint)
      );
    `);

    notify({
      type: "success",
      code: "APP5_SCHEMA_LOCATION_MASTER_READY",
      message: `APP5 location master tables ready in ${databaseName}`,
      target: "all",
    });

    return true;
  } catch (err) {
    notify({
      type: "error",
      code: "APP5_SCHEMA_LOCATION_MASTER_FAILED",
      message: err.message,
      target: "all",
    });

    throw err;
  } finally {
    connection.release();
  }
}
