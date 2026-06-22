/**
 * 📄 File: database/schema/APP3/users.js
 * Program: APP3
 * Responsibility:
 * - Create users table in specific database (idempotent)
 * - Scoped for APP3 program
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
    await connection.query(`USE \`${databaseName}\``);

    // ✅ create table (ไม่มี db_host แล้ว)
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,

        program_code VARCHAR(100) NULL,

        role VARCHAR(50) DEFAULT 'stop_service',
        profile_picture VARCHAR(255) DEFAULT '/images/default-user.png',
        id_unit INT DEFAULT NULL,
        description JSON NULL,
        created_at BIGINT NOT NULL DEFAULT (UNIX_TIMESTAMP())
      );
    `);

    /**
     * 🆕 รองรับ table เก่าที่ยังไม่มี program_code
     */
    const [programCol] = await connection.query(`
      SHOW COLUMNS FROM users LIKE 'program_code';
    `);

    if (programCol.length === 0) {
      await connection.query(`
        ALTER TABLE users
        ADD COLUMN program_code VARCHAR(100) NULL;
      `);

      notify({
        type: "info",
        code: "JS5_SCHEMA_USERS_PROGRAM_CODE_ADDED",
        message: `program_code column added to users in ${databaseName}`,
        target: "all",
      });
    }
    /**
     * 🆕 description (JSON)
     */
    const [descCol] = await connection.query(`
  SHOW COLUMNS FROM users LIKE 'description';
`);

    if (descCol.length === 0) {
      await connection.query(`
    ALTER TABLE users
    ADD COLUMN description JSON NULL;
  `);

      notify({
        type: "info",
        code: "JS5_SCHEMA_USERS_DESCRIPTION_ADDED",
        message: `description column added to users in ${databaseName}`,
        target: "all",
      });
    }

    /**
     * 🧹 ลบ db_host ถ้ายังมีอยู่ (migration cleanup)
     */
    const [dbHostCol] = await connection.query(`
      SHOW COLUMNS FROM users LIKE 'db_host';
    `);

    if (dbHostCol.length > 0) {
      await connection.query(`
        ALTER TABLE users
        DROP COLUMN db_host;
      `);

      notify({
        type: "info",
        code: "JS5_SCHEMA_USERS_DBHOST_REMOVED",
        message: `db_host column removed from users in ${databaseName}`,
        target: "all",
      });
    }

    // index
    await connection
      .query(
        `
      CREATE INDEX idx_users_username
      ON users(username);
    `,
      )
      .catch(() => {});

    await connection
      .query(
        `
      CREATE INDEX idx_users_unit
      ON users(id_unit);
    `,
      )
      .catch(() => {});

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
