/**
 * ============================================================
 * File: services/databaseAdminService.js
 * Layer: Business Logic (Admin Only)
 *
 * Purpose:
 *   - Create and Drop Databases safely
 *   - Validate database names
 *   - Prevent SQL injection
 * ============================================================
 */

import { query } from "../config/database.js";

/**
 * Validate database name
 */
function validateDatabaseName(dbName) {
  const regex = /^[a-zA-Z0-9_]+$/;
  return regex.test(dbName);
}

/**
 * ============================================================
 * Create Database
 * ============================================================
 */
export async function createDatabase(dbName) {
  console.log("DB ADMIN: createDatabase()", dbName);

  if (!validateDatabaseName(dbName)) {
    throw new Error("Invalid database name");
  }

  try {
    const sql = `CREATE DATABASE \`${dbName}\``;

    console.log("SQL:", sql);

    await query(sql);

    return {
      success: true,
      message: `Database '${dbName}' created successfully`,
    };
  } catch (error) {
    console.error("CREATE DB ERROR:", error.code, error.message);
    throw error;
  }
}

/**
 * ============================================================
 * Drop Database
 * ============================================================
 */
export async function dropDatabase(dbName) {
  console.log("DB ADMIN: dropDatabase()", dbName);

  if (!validateDatabaseName(dbName)) {
    throw new Error("Invalid database name");
  }

  try {
    const sql = `DROP DATABASE \`${dbName}\``;

    console.log("SQL:", sql);

    await query(sql);

    return {
      success: true,
      message: `Database '${dbName}' dropped successfully`,
    };
  } catch (error) {
    console.error("DROP DB ERROR:", error.code, error.message);
    throw error;
  }
}

/**
 * ============================================================
 * Show All Databases
 * ============================================================
 */
export async function showDatabases() {
  console.log("DB ADMIN: showDatabases()");

  try {
    const rows = await query("SHOW DATABASES");

    const systemDBs = ["information_schema", "mysql", "performance_schema", "sys"];

    const result = rows.map((row) => row.Database).filter((name) => !systemDBs.includes(name));

    console.log("DATABASE LIST:", result);

    return result;
  } catch (error) {
    console.error("SHOW DATABASES ERROR:", error.code, error.message);
    throw error;
  }
}

/**
 * ============================================================
 * Show Tables
 * ============================================================
 */
export async function showTables(dbName) {
  console.log("DB ADMIN: showTables()", dbName);

  if (!validateDatabaseName(dbName)) {
    throw new Error("Invalid database name");
  }

  try {
    const sql = `SHOW TABLES FROM \`${dbName}\``;

    console.log("SQL:", sql);

    const rows = await query(sql);

    if (!rows || rows.length === 0) {
      return [];
    }

    const key = Object.keys(rows[0])[0];

    const tables = rows.map((row) => row[key]);

    console.log("TABLE LIST:", tables);

    return tables;
  } catch (error) {
    console.error("SHOW TABLES ERROR:", error.code, error.message);
    throw error;
  }
}

/**
 * ============================================================
 * Drop Table
 * ============================================================
 */
export async function dropTable(dbName, tableName) {
  console.log("DB ADMIN: dropTable()", dbName, tableName);

  if (!validateDatabaseName(dbName)) {
    throw new Error("Invalid database name");
  }

  if (!validateDatabaseName(tableName)) {
    throw new Error("Invalid table name");
  }

  try {
    const sql = `DROP TABLE \`${dbName}\`.\`${tableName}\``;

    console.log("SQL:", sql);

    await query(sql);

    return {
      success: true,
      message: `Table '${tableName}' dropped from database '${dbName}'`,
    };
  } catch (error) {
    console.error("DROP TABLE ERROR:", error.code, error.message);
    throw error;
  }
}
/**
 * ============================================================
 * Show Records (Pagination)
 * ============================================================
 */
export async function showRecords(dbName, tableName, page = 1) {
  console.log("DB ADMIN: showRecords()", dbName, tableName, page);

  if (!validateDatabaseName(dbName)) {
    throw new Error("Invalid database name");
  }

  if (!validateDatabaseName(tableName)) {
    throw new Error("Invalid table name");
  }

  try {
    const PAGE_SIZE = 20;

    page = Number(page) || 1;
    page = page < 1 ? 1 : page;

    const offset = (page - 1) * PAGE_SIZE;

    /**
     * Step 1: Find Primary Key
     */
    const pkQuery = `
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = ?
        AND TABLE_NAME = ?
        AND COLUMN_KEY = 'PRI'
      LIMIT 1
    `;

    const pkRows = await query(pkQuery, [dbName, tableName]);

    let orderColumn = null;

    if (pkRows.length > 0) {
      orderColumn = pkRows[0].COLUMN_NAME;
    }

    /**
     * Step 2: Build Data Query
     */
    let sql;

    if (orderColumn) {
      sql = `
        SELECT *, \`${orderColumn}\` AS id
        FROM \`${dbName}\`.\`${tableName}\`
        ORDER BY \`${orderColumn}\` DESC
        LIMIT ${PAGE_SIZE}
        OFFSET ${offset}
      `;
    } else {
      sql = `
        SELECT *
        FROM \`${dbName}\`.\`${tableName}\`
        LIMIT ${PAGE_SIZE}
        OFFSET ${offset}
      `;
    }

    console.log("SQL:", sql);

    const rows = await query(sql);

    /**
     * Step 3: Count Total Records
     */
    const countSql = `
      SELECT COUNT(*) AS total
      FROM \`${dbName}\`.\`${tableName}\`
    `;

    const countRows = await query(countSql);

    const totalRecords = Number(countRows[0]?.total || 0);

    /**
     * Step 4: Return Pagination Result
     */
    return {
      page,
      pageSize: PAGE_SIZE,
      totalRecords,
      totalPages: Math.max(1, Math.ceil(totalRecords / PAGE_SIZE)),
      records: rows,
    };
  } catch (error) {
    console.error("SHOW RECORDS ERROR:", error.code, error.message);
    throw error;
  }
}

/**
 * ============================================================
 * Delete each Records
 * ============================================================
 */
export async function deleteEachRecord(dbName, tableName, id) {
  console.log("DB ADMIN: deleteRecord()", dbName, tableName, id);

  if (!validateDatabaseName(dbName)) {
    throw new Error("Invalid database name");
  }

  if (!validateDatabaseName(tableName)) {
    throw new Error("Invalid table name");
  }

  try {
    /**
     * Step 1: Find Primary Key
     */
    const pkQuery = `
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = ?
        AND TABLE_NAME = ?
        AND COLUMN_KEY = 'PRI'
      LIMIT 1
    `;

    const pkRows = await query(pkQuery, [dbName, tableName]);

    if (pkRows.length === 0) {
      throw new Error("Table has no primary key");
    }

    const primaryKey = pkRows[0].COLUMN_NAME;

    /**
     * Step 2: Delete Record
     */
    const sql = `
      DELETE FROM \`${dbName}\`.\`${tableName}\`
      WHERE \`${primaryKey}\` = ?
      LIMIT 1
    `;

    console.log("SQL:", sql);

    const result = await query(sql, [id]);

    return {
      success: true,
      affectedRows: result.affectedRows || 0,
      deletedId: id,
    };
  } catch (error) {
    console.error("DELETE RECORD ERROR:", error.code, error.message);
    throw error;
  }
}

/**
 * ============================================================
 * Delete all Records
 * ============================================================
 */

export async function deleteRecords(dbName, tableName) {
  console.log("DB ADMIN: deleteRecords()", dbName, tableName);

  if (!validateDatabaseName(dbName)) {
    throw new Error("Invalid database name");
  }

  if (!validateDatabaseName(tableName)) {
    throw new Error("Invalid table name");
  }

  try {
    const sql = `
      DELETE FROM \`${dbName}\`.\`${tableName}\`
    `;

    console.log("SQL:", sql);

    const result = await query(sql);

    return {
      success: true,
      message: `All records deleted from '${tableName}'`,
      affectedRows: result.affectedRows,
    };
  } catch (error) {
    console.error("DELETE RECORDS ERROR:", error.code, error.message);
    throw error;
  }
}

//   ============================================================
//  * Show Table Structure
//  * ============================================================
//  */
export async function showTableStructure(dbName, tableName) {
  console.log("DB ADMIN: showTableStructure()", dbName, tableName);

  const regex = /^[a-zA-Z0-9_]+$/;

  if (!regex.test(dbName)) {
    throw new Error("Invalid database name");
  }

  if (!regex.test(tableName)) {
    throw new Error("Invalid table name");
  }

  try {
    const sql = `
      SHOW COLUMNS FROM \`${dbName}\`.\`${tableName}\`
    `;

    console.log("SQL:", sql);

    const rows = await query(sql);

    return rows;
  } catch (error) {
    console.error("SHOW STRUCTURE ERROR:", error.code, error.message);
    throw error;
  }
}
