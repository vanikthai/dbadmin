/**
 * 📄 File: models/APP3/face_login_logs.js
 * Program: APP3
 * Database: MySQL
 */

import { getDB } from "../../config/database.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP3;

class FaceLoginLogs {
  async resolveConnection(databaseOrDb = DEFAULT_DB) {
    let conn;

    if (typeof databaseOrDb === "string") {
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
  // ➕ Create Log
  // ───────────────────────────────

  async addLog(
    databaseOrDb = DEFAULT_DB,
    { user_id, similarity_score = null, login_status, ip_address = null, user_agent = null },
  ) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [result] = await conn.query(
        `
        INSERT INTO face_login_logs
        (
          user_id,
          similarity_score,
          login_status,
          ip_address,
          user_agent
        )
        VALUES
        (?, ?, ?, ?, ?)
        `,
        [user_id, similarity_score, login_status, ip_address, user_agent],
      );

      return result.insertId;
    } finally {
      conn.release();
    }
  }

  // ───────────────────────────────
  // 🔍 User Logs
  // ───────────────────────────────

  async findByUserId(databaseOrDb = DEFAULT_DB, user_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT *
        FROM face_login_logs
        WHERE user_id = ?
        ORDER BY log_id DESC
        `,
        [user_id],
      );

      return rows;
    } finally {
      conn.release();
    }
  }

  // ───────────────────────────────
  // 📋 All Logs
  // ───────────────────────────────

  async getAll(databaseOrDb = DEFAULT_DB) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT *
        FROM face_login_logs
        ORDER BY log_id DESC
        `,
      );

      return rows;
    } finally {
      conn.release();
    }
  }
}

export default new FaceLoginLogs();
