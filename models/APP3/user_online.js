/**
 * 📄 File: models/APP3/user_online.js
 * Program: APP3
 * Responsibility:
 * - Manage realtime user_online state
 */

import { getDB } from "../../config/database.js";
import { notify } from "../../core/notifier.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP3;

class UserOnline {
  // ───────────────────────────────
  // 🔌 Resolve Connection (reuse pattern)
  // ───────────────────────────────
  async resolveConnection(databaseOrDb = DEFAULT_DB) {
    let conn;

    if (typeof databaseOrDb === "string") {
      if (!/^[a-zA-Z0-9_]+$/.test(databaseOrDb)) {
        throw new Error("Invalid database name");
      }

      const pool = getDB();
      conn = await pool.getConnection();

      await conn.query("USE ??", [databaseOrDb]);
    } else if (databaseOrDb && typeof databaseOrDb.getConnection === "function") {
      conn = await databaseOrDb.getConnection();
    } else {
      throw new Error("Invalid database connection");
    }

    return conn;
  }

  // ───────────────────────────────
  // 🟢 Set User Online (UPSERT)
  // ───────────────────────────────
  async setOnline(databaseOrDb = DEFAULT_DB, user) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const { user_id, username, profile_picture, id_unit, program_code } = user;

      await conn.query(
        `
        INSERT INTO user_online
        (user_id, username, profile_picture, id_unit, program_code, is_online, updated_at)
        VALUES (?, ?, ?, ?, ?, TRUE, UNIX_TIMESTAMP())
        ON DUPLICATE KEY UPDATE
          username = VALUES(username),
          profile_picture = VALUES(profile_picture),
          id_unit = VALUES(id_unit),
          program_code = VALUES(program_code),
          is_online = TRUE,
          updated_at = UNIX_TIMESTAMP()
      `,
        [user_id, username, profile_picture, id_unit, program_code],
      );

      notify({
        type: "info",
        code: "USER_ONLINE",
        message: `🟢 ${username} is online`,
        data: { user_id },
        target: "all",
      });

      return true;
    } finally {
      conn.release();
    }
  }

  // ───────────────────────────────
  // 🔴 Set User Offline
  // ───────────────────────────────
  async setOffline(databaseOrDb = DEFAULT_DB, user_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [result] = await conn.query(
        `
        UPDATE user_online
        SET is_online = FALSE,
            last_seen = UNIX_TIMESTAMP(),
            updated_at = UNIX_TIMESTAMP()
        WHERE user_id = ?
      `,
        [user_id],
      );

      if (result.affectedRows === 0) {
        return false;
      }

      notify({
        type: "warning",
        code: "USER_OFFLINE",
        message: `🔴 user_id=${user_id} offline`,
        data: { user_id },
        target: "all",
      });

      return true;
    } finally {
      conn.release();
    }
  }

  // ───────────────────────────────
  // 📋 Get Online Users
  // ───────────────────────────────
  async getOnlineUsers(databaseOrDb = DEFAULT_DB) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(`
        SELECT *
        FROM user_online
        WHERE is_online = TRUE
        ORDER BY updated_at DESC
      `);

      return rows;
    } finally {
      conn.release();
    }
  }

  // ───────────────────────────────
  // 🔍 Check Online
  // ───────────────────────────────
  async isOnline(databaseOrDb = DEFAULT_DB, user_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT is_online
        FROM user_online
        WHERE user_id = ?
        LIMIT 1
      `,
        [user_id],
      );

      return rows[0]?.is_online || false;
    } finally {
      conn.release();
    }
  }
}

export default new UserOnline();
