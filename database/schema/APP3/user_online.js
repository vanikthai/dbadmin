/**
 * 📄 File: database/schema/APP3/user_online.js
 * Program: APP3
 * Responsibility:
 * - Track user online status (realtime support)
 */

import { getDB } from "../../../config/database.js";
import { notify } from "../../../core/notifier.js";

/**
 * Initialize user_online table
 * @param {string} databaseName
 */
export async function initUserOnlineSchema(databaseName) {
  if (!databaseName || typeof databaseName !== "string") {
    throw new Error("Database name is required");
  }

  const pool = getDB();
  const connection = await pool.getConnection();

  try {
    await connection.query(`USE \`${databaseName}\``);

    /**
     * ✅ Create table
     */
    await connection.query(`
      CREATE TABLE IF NOT EXISTS user_online (
        user_id VARCHAR(100) PRIMARY KEY,

        username VARCHAR(100) NULL,
        profile_picture VARCHAR(255) NULL,
        id_unit INT NULL,
        program_code VARCHAR(100) NULL,

        is_online BOOLEAN DEFAULT TRUE,

        last_seen BIGINT NULL,
        updated_at BIGINT NOT NULL DEFAULT (UNIX_TIMESTAMP()),

        INDEX idx_online_status (is_online),
        INDEX idx_online_unit (id_unit)
      );
    `);

    /**
     * 🧩 Migration helper
     */
    const addColumnIfMissing = async (column, sql, code) => {
      const [rows] = await connection.query(`
        SHOW COLUMNS FROM user_online LIKE '${column}';
      `);

      if (rows.length === 0) {
        await connection.query(sql);

        notify({
          type: "info",
          code,
          message: `${column} added to user_online in ${databaseName}`,
          target: "all",
        });
      }
    };

    /**
     * 🆕 ensure columns (กัน schema เก่า)
     */
    await addColumnIfMissing(
      "username",
      `ALTER TABLE user_online ADD COLUMN username VARCHAR(100) NULL;`,
      "APP3_USER_ONLINE_USERNAME_ADDED"
    );

    await addColumnIfMissing(
      "profile_picture",
      `ALTER TABLE user_online ADD COLUMN profile_picture VARCHAR(255) NULL;`,
      "APP3_USER_ONLINE_PROFILE_ADDED"
    );

    await addColumnIfMissing(
      "id_unit",
      `ALTER TABLE user_online ADD COLUMN id_unit INT NULL;`,
      "APP3_USER_ONLINE_UNIT_ADDED"
    );

    await addColumnIfMissing(
      "program_code",
      `ALTER TABLE user_online ADD COLUMN program_code VARCHAR(100) NULL;`,
      "APP3_USER_ONLINE_PROGRAM_ADDED"
    );

    await addColumnIfMissing(
      "last_seen",
      `ALTER TABLE user_online ADD COLUMN last_seen BIGINT NULL;`,
      "APP3_USER_ONLINE_LAST_SEEN_ADDED"
    );

    await addColumnIfMissing(
      "updated_at",
      `ALTER TABLE user_online ADD COLUMN updated_at BIGINT NOT NULL DEFAULT (UNIX_TIMESTAMP());`,
      "APP3_USER_ONLINE_UPDATED_AT_ADDED"
    );

    /**
     * 📈 Index
     */
    await connection.query(`
      CREATE INDEX idx_online_status ON user_online(is_online);
    `).catch(() => {});

    await connection.query(`
      CREATE INDEX idx_online_unit ON user_online(id_unit);
    `).catch(() => {});

    notify({
      type: "success",
      code: "APP3_USER_ONLINE_READY",
      message: `user_online ready in ${databaseName}`,
      target: "all",
    });

    return true;

  } catch (err) {

    notify({
      type: "error",
      code: "APP3_USER_ONLINE_FAILED",
      message: err.message,
      target: "all",
    });

    throw err;

  } finally {
    connection.release();
  }
}