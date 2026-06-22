/**
 * 📄 File: database/schema/SYSTEM/program_registry.js
 * Program: SYSTEM
 * Responsibility:
 * - Ensure core "admin" database exists
 * - Create program_registry table (idempotent)
 * - Must run during bootstrap
 */

import { getDB } from "../../../config/database.js";
import { notify } from "../../../core/notifier.js";

const CORE_ADMIN_DB = "admin";

/**
 * Initialize SYSTEM core database + registry table
 */
export async function initProgramRegistrySchema() {

  const pool = getDB();
  const connection = await pool.getConnection();

  try {
    /**
     * 1️⃣ Ensure admin database exists
     */
    await connection.query(`
      CREATE DATABASE IF NOT EXISTS \`${CORE_ADMIN_DB}\`
    `);

    /**
     * 2️⃣ Switch to admin database
     */
    await connection.query(`USE \`${CORE_ADMIN_DB}\``);

    /**
     * 3️⃣ Create program_registry table
     */
    await connection.query(`
      CREATE TABLE IF NOT EXISTS program_registry (
        id INT AUTO_INCREMENT PRIMARY KEY,

        program_code VARCHAR(100) UNIQUE NOT NULL,

        db_host VARCHAR(255) NOT NULL,
        db_port INT DEFAULT 3306,
        db_name VARCHAR(100) NOT NULL,
        db_user VARCHAR(100) NOT NULL,
        db_password TEXT NOT NULL,

        api_token VARCHAR(255) NOT NULL,
        secret_key VARCHAR(255) NOT NULL,

        is_active BOOLEAN DEFAULT TRUE,
        config JSON NULL,

        created_at BIGINT NOT NULL,
        updated_at BIGINT NULL
      );
    `);

    /**
     * 4️⃣ Indexes (ignore duplicate errors safely)
     */
    await connection.query(`
      CREATE INDEX idx_program_code
      ON program_registry(program_code);
    `).catch(() => {});

    await connection.query(`
      CREATE INDEX idx_program_active
      ON program_registry(is_active);
    `).catch(() => {});

    notify({
      type: "success",
      code: "SYSTEM_CORE_READY",
      message: "Core admin database and program_registry ready",
      target: "all",
    });

    return true;

  } catch (err) {

    notify({
      type: "error",
      code: "SYSTEM_CORE_FAILED",
      message: err.message,
      target: "all",
    });

    throw err;

  } finally {
    connection.release();
  }
}