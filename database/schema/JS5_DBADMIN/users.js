/**
 * 📄 File: database/schema/JS5_DBADMIN/users.js
 * Program: JS5_DBADMIN
 * Responsibility:
 * - Create users table in specific database (idempotent)
 * - Scoped for JS5_DBADMIN program
 */

import { getDB } from "../../../config/database.js";
import { notify } from "../../../core/notifier.js";

/**
 * Initialize users table in specific database
 * @param {string} databaseName
 */
export async function initUserSchema(databaseName) {
  if (!databaseName || typeof databaseName !== "string") {
    throw new Error("Database name is required");
  }

  const pool = getDB();
  const connection = await pool.getConnection();

  try {
    // เลือกฐานข้อมูลตาม parameter
    await connection.query(`USE \`${databaseName}\``);

    // สร้างตาราง users
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'stop_service',
        profile_picture VARCHAR(255) DEFAULT '/images/default-user.png',
        id_unit INT DEFAULT NULL,
        created_at BIGINT NOT NULL DEFAULT (UNIX_TIMESTAMP())
      );
    `);

    // สร้าง index (MySQL บางเวอร์ชันไม่รองรับ IF NOT EXISTS)
    await connection.query(`
      CREATE INDEX idx_users_username
      ON users(username);
    `).catch(() => {});

    await connection.query(`
      CREATE INDEX idx_users_unit
      ON users(id_unit);
    `).catch(() => {});

    notify({
      type: "success",
      code: "JS5_SCHEMA_USERS_READY",
      message: `JS5_DBADMIN.users ready in ${databaseName}`,
      target: "all",
    });

    return true;

  } catch (err) {

    notify({
      type: "error",
      code: "JS5_SCHEMA_USERS_FAILED",
      message: err.message,
      target: "all",
    });

    throw err;

  } finally {
    connection.release();
  }
}