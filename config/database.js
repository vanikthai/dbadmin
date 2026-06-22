/**
 * =====================================================================
 * File: config/database.js
 * Layer: Infrastructure / Configuration
 *
 * Purpose:
 *   - Initialize and manage MySQL connection pool
 *   - Provide centralized database access for entire system
 *
 * IMPORTANT RULES:
 *   1. initDatabase() must be called ONLY ONCE during system startup.
 *   2. Always use query() for standard queries.
 *   3. getDB() should be used only for advanced cases (transactions).
 * =====================================================================
 */

import mysql from "mysql2/promise";
import { notify } from "../core/notifier.js";

let pool;
let dbStatus = false;

/**
 * ============================================================
 * Initialize MySQL Connection Pool
 * ============================================================
 */
export async function initDatabase() {
  try {

    const host = process.env.ADMIN_DB_HOST || "127.0.0.1";
    const user = process.env.ADMIN_DB_USER;
    const password = process.env.ADMIN_DB_PASS;
    const port = process.env.ADMIN_DB_PORT || 3306;

    if (!user) {
      throw new Error("ADMIN_DB_USER is not defined in environment");
    }

    console.log("🔌 Initializing database connection...");
    console.log("DB Host:", host);
    console.log("DB User:", user);

    pool = mysql.createPool({
      host,
      user,
      password,
      port,

      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,

      connectTimeout: 10000,
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000
    });

    /**
     * Test connection
     */
    const connection = await pool.getConnection();
    connection.release();

    dbStatus = true;

    console.log("✅ Database connection pool initialized");

    notify({
      type: "success",
      code: "DB_CONNECTED",
      message: "Database connection pool initialized",
      target: "role",
      role: "admin"
    });

  } catch (error) {

    dbStatus = false;

    console.error("❌ Database initialization failed:", error.message);

    notify({
      type: "error",
      code: "DB_INIT_FAILED",
      message: `Database initialization failed: ${error.message}`,
      data: { error: error.message },
      target: "role",
      role: "admin"
    });

    throw error;
  }
}

/**
 * ============================================================
 * Check Database Connection Status
 * ============================================================
 */
export function isDatabaseConnected() {
  return dbStatus;
}

/**
 * ============================================================
 * Get Database Pool
 * Used for transactions
 * ============================================================
 */
export function getDB() {
  if (!pool) {
    throw new Error("Database not initialized. Call initDatabase() first.");
  }
  return pool;
}

/**
 * ============================================================
 * Execute Query (Safe Wrapper)
 * Standard queries should use this
 * ============================================================
 */
export async function query(sql, params = []) {

  if (!pool) {
    throw new Error("Database not initialized");
  }

  try {

    /**
     * ใช้ pool.execute โดยตรง
     * เพื่อไม่ให้เกิด connection leak
     */
    const [rows] = await pool.execute(sql, params);

    return rows;

  } catch (error) {

    console.error("❌ Database Query Error:", error.code, error.message);

    notify({
      type: "error",
      code: "DB_QUERY_ERROR",
      message: "Database query execution failed",
      data: {
        error: error.message,
        code: error.code
      },
      target: "role",
      role: "admin"
    });

    throw error;
  }
}