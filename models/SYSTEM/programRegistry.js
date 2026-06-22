/**
 * 📄 File: models/SYSTEM/programRegistry.js
 * Program: SYSTEM
 * Database: admin (core system db)
 */

import crypto from "crypto";
import { getDB } from "../../config/database.js";
import { notify } from "../../core/notifier.js";

const CORE_DB = "admin";

class ProgramRegistry {

  /**
   * Get connection to core admin database
   */
  async getConnection() {

    const pool = getDB();
    const connection = await pool.getConnection();

    await connection.query(`USE \`${CORE_DB}\``);

    return connection;

  }

  // ───────────────────────────────
  // 🔍 Finders
  // ───────────────────────────────

  async findByCode(programCode) {

    const conn = await this.getConnection();

    try {

      const [rows] = await conn.query(
        "SELECT * FROM program_registry WHERE program_code = ?",
        [programCode]
      );

      return rows[0] || null;

    } finally {

      conn.release();

    }

  }

  async getAll() {

    const conn = await this.getConnection();

    try {

      const [rows] = await conn.query(
        "SELECT * FROM program_registry ORDER BY id DESC"
      );

      return rows;

    } finally {

      conn.release();

    }

  }

  // ───────────────────────────────
  // ➕ Create Program
  // ───────────────────────────────

  async createProgram(data) {

    const {
      program_code,
      db_host,
      db_port = 3306,
      db_name,
      db_user,
      db_password
    } = data;

    const conn = await this.getConnection();

    try {

      await conn.beginTransaction();

      const [existing] = await conn.query(
        "SELECT id FROM program_registry WHERE program_code = ?",
        [program_code]
      );

      if (existing.length > 0) {
        throw new Error("Program already exists");
      }

      const api_token = crypto.randomBytes(32).toString("hex");
      const secret_key = crypto.randomBytes(32).toString("hex");

      const now = Math.floor(Date.now() / 1000);

      await conn.query(
        `
        INSERT INTO program_registry
        (
          program_code,
          db_host,
          db_port,
          db_name,
          db_user,
          db_password,
          api_token,
          secret_key,
          is_active,
          created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          program_code,
          db_host,
          db_port,
          db_name,
          db_user,
          db_password,
          api_token,
          secret_key,
          true,
          now
        ]
      );

      await conn.commit();

      notify({
        type: "success",
        code: "PROGRAM_CREATED",
        message: `Program ${program_code} registered`,
        target: "all",
      });

      return this.findByCode(program_code);

    } catch (err) {

      await conn.rollback();

      throw err;

    } finally {

      conn.release();

    }

  }

  // ───────────────────────────────
  // 🔄 Activate / Deactivate
  // ───────────────────────────────

  async setActive(programCode, isActive) {

    const conn = await this.getConnection();

    try {

      const now = Math.floor(Date.now() / 1000);

      const [result] = await conn.query(
        `
        UPDATE program_registry
        SET is_active = ?, updated_at = ?
        WHERE program_code = ?
        `,
        [isActive, now, programCode]
      );

      if (result.affectedRows === 0) {
        throw new Error("Program not found");
      }

      notify({
        type: "info",
        code: "PROGRAM_STATUS_UPDATED",
        message: `Program ${programCode} status changed`,
        target: "all",
      });

      return true;

    } finally {

      conn.release();

    }

  }

  // ───────────────────────────────
  // 🔑 Rotate API Token
  // ───────────────────────────────

  async regenerateApiToken(programCode) {

    const conn = await this.getConnection();

    try {

      const token = crypto.randomBytes(32).toString("hex");

      const [result] = await conn.query(
        `
        UPDATE program_registry
        SET api_token = ?, updated_at = ?
        WHERE program_code = ?
        `,
        [token, Math.floor(Date.now()/1000), programCode]
      );

      if (result.affectedRows === 0) {
        throw new Error("Program not found");
      }

      return this.findByCode(programCode);

    } finally {

      conn.release();

    }

  }

  // ───────────────────────────────
  // 🔐 Rotate Secret Key
  // ───────────────────────────────

  async regenerateSecretKey(programCode) {

    const conn = await this.getConnection();

    try {

      const secret = crypto.randomBytes(32).toString("hex");

      const [result] = await conn.query(
        `
        UPDATE program_registry
        SET secret_key = ?, updated_at = ?
        WHERE program_code = ?
        `,
        [secret, Math.floor(Date.now()/1000), programCode]
      );

      if (result.affectedRows === 0) {
        throw new Error("Program not found");
      }

      return this.findByCode(programCode);

    } finally {

      conn.release();

    }

  }

  // ───────────────────────────────
  // ❌ Delete Program
  // ───────────────────────────────

  async deleteProgram(programCode) {

    const conn = await this.getConnection();

    try {

      const [result] = await conn.query(
        "DELETE FROM program_registry WHERE program_code = ?",
        [programCode]
      );

      if (result.affectedRows === 0) {
        throw new Error("Program not found");
      }

      notify({
        type: "warning",
        code: "PROGRAM_DELETED",
        message: `Program ${programCode} removed`,
        target: "all",
      });

      return true;

    } finally {

      conn.release();

    }

  }

  // ───────────────────────────────
// 🔐 Verify Program API
// ───────────────────────────────

async verifyProgramAPI(programCode, apiToken) {

  const conn = await this.getConnection();

  try {

    const [rows] = await conn.query(
      `
      SELECT *
      FROM program_registry
      WHERE program_code = ?
      AND api_token = ?
      LIMIT 1
      `,
      [programCode, apiToken]
    );

    if (rows.length === 0) {

      return {
        success: false,
        code: "PROGRAM_INVALID_CREDENTIAL",
        message: "Program code or API token invalid"
      };

    }

    const program = rows[0];

    if (!program.is_active) {

      return {
        success: false,
        code: "PROGRAM_DISABLED",
        message: "Program is not active"
      };

    }

    return {
      success: true,
      program
    };

  } catch (err) {

    return {
      success: false,
      code: "PROGRAM_VERIFY_ERROR",
      message: err.message
    };

  } finally {

    conn.release();

  }

}

}

export default new ProgramRegistry();