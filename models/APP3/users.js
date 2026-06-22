/**
 * 📄 File: models/JS5_DBADMIN/users.js
 * Program: JS5_DBADMIN
 * Database: MySQL (Dynamic per databaseName or req.db)
 */

import bcrypt from "bcrypt";
import { getDB } from "../../config/database.js";
import { notify } from "../../core/notifier.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP3;

class Users {
  /**
   * Resolve database connection
   * รองรับ
   * 1. databaseName (string)
   * 2. req.db (mysql pool จาก middleware)
   */
  async resolveConnection(databaseOrDb = DEFAULT_DB) {
    let conn;

    if (typeof databaseOrDb === "string") {
      const databaseName = databaseOrDb;

      if (!/^[a-zA-Z0-9_]+$/.test(databaseName)) {
        throw new Error("Invalid database name");
      }

      const pool = getDB();
      conn = await pool.getConnection();

      await conn.query("USE ??", [databaseName]);

      // ❗ fallback mode (ไม่มี db_host)
      conn.__db_host = null;
    } else if (databaseOrDb && typeof databaseOrDb.getConnection === "function") {
      conn = await databaseOrDb.getConnection();

      // ✅ ดึง host จาก pool config
      conn.__db_host = databaseOrDb.config?.connectionConfig?.host || null;
    } else {
      throw new Error("Invalid database connection");
    }

    return conn;
  }

  // ───────────────────────────────
  // 🔍 Finders
  // ───────────────────────────────

  async findById(databaseOrDb = DEFAULT_DB, id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `SELECT *
         FROM users
         WHERE id = ?`,
        [id],
      );

      return rows[0] || null;
    } finally {
      conn.release();
    }
  }
  //=================================
  // 🔍 Find by Username + Program Code
  //=================================
  async findByUsername(databaseOrDb = DEFAULT_DB, username, program = null) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const programCode = program?.program_code;

      if (!programCode) {
        throw new Error("Program code missing");
      }

      console.log("🔍 Finding user by username:", {
        username,
        program_code: programCode,
      });

      const [rows] = await conn.query(
        `
      SELECT *
      FROM users
      WHERE username = ?
      AND program_code = ?
      LIMIT 1
      `,
        [username, programCode],
      );

      return rows[0] || null;
    } catch (err) {
      console.error("❌ findByUsername ERROR:", err);

      throw err;
    } finally {
      conn.release();
    }
  }
  // ───────────────────────────────
  // 👤 Create User
  // ───────────────────────────────
  async addUser(databaseOrDb = DEFAULT_DB, username, password, program = null) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.beginTransaction();

      // ✅ ใช้ program_code แทน db_host
      const programCode = program?.program_code || null;

      const [existing] = await conn.query(`SELECT id FROM users WHERE username = ? AND program_code = ? LIMIT 1`, [
        username,
        programCode,
      ]);

      if (existing.length) {
        throw new Error("Username นี้มีอยู่แล้วในโปรแกรมนี้");
      }

      const [countRows] = await conn.query(`SELECT COUNT(*) as count FROM users WHERE program_code = ?`, [programCode]);

      const role = countRows?.[0]?.count === 0 ? "admin" : "stop_service";

      const hashed = await bcrypt.hash(password, 10);

      const [result] = await conn.query(
        `
      INSERT INTO users
      (username, password, role, profile_picture, created_at, program_code)
      VALUES (?, ?, ?, ?, NOW(), ?)
      `,
        [username, hashed, role, "/images/default-user.png", programCode],
      );

      await conn.commit();

      notify({
        type: "success",
        code: "USER_CREATED",
        message: `สร้างผู้ใช้ใหม่: ${username} (${role})`,
        data: { id: result.insertId, role },
        target: "all",
      });

      const [userRows] = await conn.query(`SELECT * FROM users WHERE id = ?`, [result.insertId]);

      return userRows[0] || null;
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

  async validatePassword(databaseOrDb = DEFAULT_DB, username, password, program = null) {
    const user = await this.findByUsername(
      databaseOrDb,
      username,
      program, // ✅ สำคัญ
    );

    if (!user) return false;

    const match = await bcrypt.compare(password, user.password);

    return match ? user : false;
  }

  // ───────────────────────────────
  // 🗑 Delete User
  // ───────────────────────────────

  async deleteUser(databaseOrDb = DEFAULT_DB, username) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [result] = await conn.query(`DELETE FROM users WHERE username = ?`, [username]);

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

  // ───────────────────────────────
  // 📋 Last 100 Users
  // ───────────────────────────────

  async getLastUsers(databaseOrDb = DEFAULT_DB, program = null) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const programCode = program?.program_code;

      if (!programCode) {
        throw new Error("Program code is required");
      }

      const [rows] = await conn.query(
        `
      SELECT
        id,
        username,
        role,
        id_unit,
        profile_picture,
        created_at,
        program_code
      FROM users
      WHERE program_code = ?
      ORDER BY id DESC
      LIMIT 100
      `,
        [programCode],
      );

      return rows;
    } finally {
      conn.release();
    }
  }
  // ───────────────────────────────
  // 🔧 Update User Role
  // ───────────────────────────────

  async updateRole(databaseOrDb = DEFAULT_DB, username, role) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [result] = await conn.query(
        `
        UPDATE users
        SET role = ?
        WHERE username = ?
        `,
        [role, username],
      );

      if (result.affectedRows === 0) {
        throw new Error("ไม่พบผู้ใช้");
      }

      notify({
        type: "warning",
        code: "USER_ROLE_UPDATED",
        message: `เปลี่ยน role ผู้ใช้ ${username} → ${role}`,
        data: { username, role },
        target: "all",
      });

      const [rows] = await conn.query(
        `
        SELECT *
        FROM users
        WHERE username = ?
        `,
        [username],
      );

      return rows[0] || null;
    } finally {
      conn.release();
    }
  }

  // ───────────────────────────────
  // 🔧 Update Username (by id)
  // ───────────────────────────────

  async updateUsernameById(databaseOrDb = DEFAULT_DB, id, username) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.beginTransaction();

      const [dup] = await conn.query(`SELECT id FROM users WHERE username = ? AND id != ? LIMIT 1`, [username, id]);

      if (dup.length) {
        throw new Error("Username นี้ถูกใช้แล้ว");
      }

      const [result] = await conn.query(
        `
        UPDATE users
        SET username = ?
        WHERE id = ?
        `,
        [username, id],
      );

      if (result.affectedRows === 0) {
        throw new Error("ไม่พบผู้ใช้");
      }

      await conn.commit();

      notify({
        type: "warning",
        code: "USER_USERNAME_UPDATED",
        message: `เปลี่ยน username user_id=${id} → ${username}`,
        data: { id, username },
        target: "all",
      });

      return true;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  // ───────────────────────────────
  // 🔧 Update Profile Picture
  // ───────────────────────────────

  async updateProfilePictureById(databaseOrDb = DEFAULT_DB, id, profile_picture) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [result] = await conn.query(
        `
        UPDATE users
        SET profile_picture = ?
        WHERE id = ?
        `,
        [profile_picture, id],
      );

      if (result.affectedRows === 0) {
        throw new Error("ไม่พบผู้ใช้");
      }

      notify({
        type: "warning",
        code: "USER_AVATAR_UPDATED",
        message: `เปลี่ยน profile picture user_id=${id}`,
        data: { id, profile_picture },
        target: "all",
      });

      return true;
    } finally {
      conn.release();
    }
  }

  // ───────────────────────────────
  // 🔧 Update Unit
  // ───────────────────────────────

  async updateUnitById(databaseOrDb = DEFAULT_DB, id, id_unit) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [result] = await conn.query(
        `
        UPDATE users
        SET id_unit = ?
        WHERE id = ?
        `,
        [id_unit, id],
      );

      if (result.affectedRows === 0) {
        throw new Error("ไม่พบผู้ใช้");
      }

      notify({
        type: "warning",
        code: "USER_UNIT_UPDATED",
        message: `เปลี่ยนหน่วยงาน user_id=${id} → ${id_unit}`,
        data: { id, id_unit },
        target: "all",
      });

      return true;
    } finally {
      conn.release();
    }
  }
  // ───────────────────────────────
  // 🔧 Update Description
  // ───────────────────────────────

  async updateDescription(databaseOrDb = DEFAULT_DB, id, description) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      let payload = null;

      if (description && typeof description === "object") {
        payload = JSON.stringify(description);
        console.log("🔧 Storing description as JSON string:", payload);
      } else if (typeof description === "string") {
        payload = description;
      } else {
        payload = null;
      }

      const [result] = await conn.query(
        `
      UPDATE users
      SET description = ?
      WHERE id = ?
      `,
        [payload, id],
      );

      if (result.affectedRows === 0) {
        throw new Error("ไม่พบผู้ใช้");
      }

      notify({
        type: "warning",
        code: "USER_DESCRIPTION_UPDATED",
        message: `อัปเดต description user_id=${id}`,
        data: {
          id,
          // log object กลับ (อ่านง่ายกว่า string)
          description: typeof description === "string" ? description : payload ? JSON.parse(payload) : null,
        },
        target: "all",
      });

      return true;
    } catch (err) {
      console.error("🔴 DB UPDATE ERROR:", err);
      throw err;
    } finally {
      if (conn.release) conn.release();
    }
  }
}

export default new Users();
