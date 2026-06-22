/**
 * 📄 File: models/JS5_DBADMIN/users.js
 * Program: JS5_DBADMIN
 * Database: MySQL (Dynamic per databaseName)
 */

import bcrypt from "bcrypt";
import { getDB } from "../../config/database.js";
import { notify } from "../../core/notifier.js";
import { initUserSchema } from "../../database/schema/JS5_DBADMIN/users.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.JS5_DBADMIN;
class Users {
  /**
   * Get connection for specific database
   */
  async getConnection(databaseName = DEFAULT_DB) {
    const pool = getDB();
    const connection = await pool.getConnection();

    await connection.query(`USE \`${databaseName}\``);

    return connection;
  }

  // ───────────────────────────────
  // 🔍 Finders
  // ───────────────────────────────

  async findById(databaseName = DEFAULT_DB, id) {
    const conn = await this.getConnection(databaseName);

    try {
      const [rows] = await conn.query("SELECT * FROM users WHERE id = ?", [id]);

      return rows[0] || null;
    } finally {
      conn.release();
    }
  }

  async findByUsername(databaseName = DEFAULT_DB, username) {
    const conn = await this.getConnection(databaseName);

    try {
      const [rows] = await conn.query("SELECT * FROM users WHERE username = ?", [username]);

      return rows[0] || null;
    } finally {
      conn.release();
    }
  }

  // ───────────────────────────────
  // 👤 Create User
  // ───────────────────────────────
  async addUser(databaseName = DEFAULT_DB, username, password) {
    await initUserSchema(databaseName);

    const existing = await this.findByUsername(databaseName, username);

    if (existing) {
      throw new Error("Username นี้มีอยู่แล้ว");
    }

    const conn = await this.getConnection(databaseName);

    try {
      await conn.beginTransaction();

      const [countRows] = await conn.query("SELECT COUNT(*) as count FROM users");

      const role = countRows[0].count === 0 ? "admin" : "stop_service";

      const hashed = await bcrypt.hash(password, 10);

      const [result] = await conn.query(
        `
        INSERT INTO users
        (username, password, role, profile_picture, created_at)
        VALUES (?, ?, ?, ?, ?)
        `,
        [username, hashed, role, "/images/default-user.png", Date.now()],
      );

      await conn.commit();

      notify({
        type: "success",
        code: "USER_CREATED",
        message: `สร้างผู้ใช้ใหม่: ${username} (${role})`,
        data: { id: result.insertId, role },
        target: "all",
      });

      return this.findById(databaseName, result.insertId);
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  // ───────────────────────────────
  // 🔐 Validate Login
  // ───────────────────────────────
  async validatePassword(databaseName = DEFAULT_DB, username, password) {
    const user = await this.findByUsername(databaseName, username);

    if (!user) return false;

    const match = await bcrypt.compare(password, user.password);

    return match ? user : false;
  }

  // ───────────────────────────────
  // 🗑 Delete User
  // ───────────────────────────────
  async deleteUser(databaseName = DEFAULT_DB, username) {
    const conn = await this.getConnection(databaseName);

    try {
      const [result] = await conn.query("DELETE FROM users WHERE username = ?", [username]);

      if (result.affectedRows === 0) {
        throw new Error("ไม่พบผู้ใช้");
      }

      notify({
        type: "error",
        code: "USER_DELETED",
        message: `ลบผู้ใช้ ${username}`,
        target: "all",
      });

      return true;
    } finally {
      conn.release();
    }
  }
}

export default new Users();
