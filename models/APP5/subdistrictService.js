/**
 * 📄 File: services/subdistrictService.js
 */

import { getDB } from "../../config/database.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP5;

/**
 * Resolve DB connection
 */
async function resolveConnection(databaseOrDb = DEFAULT_DB) {
  let conn;

  if (typeof databaseOrDb === "string") {
    const databaseName = databaseOrDb;

    if (!/^[a-zA-Z0-9_]+$/.test(databaseName)) {
      throw new Error("Invalid database name");
    }

    const pool = getDB();
    conn = await pool.getConnection();

    await conn.query("USE ??", [databaseName]);
  } else if (databaseOrDb && typeof databaseOrDb.getConnection === "function") {
    conn = await databaseOrDb.getConnection();
  } else {
    throw new Error("Invalid database connection");
  }

  return conn;
}

/**
 * Create subdistrict
 */
export async function createSubdistrict(name, district_id, databaseOrDb = DEFAULT_DB) {
  if (!name || typeof name !== "string" || !name.trim()) {
    throw new Error("subdistrict is required");
  }

  if (!district_id) {
    throw new Error("district_id is required");
  }

  const cleanName = name.trim();
  const conn = await resolveConnection(databaseOrDb);

  try {
    const [res] = await conn.query(`INSERT INTO subdistricts (subdistrict, district_id) VALUES (?, ?)`, [
      cleanName,
      district_id,
    ]);

    return {
      id: res.insertId,
      subdistrict: cleanName,
      district_id,
    };
  } catch (err) {
    console.error("🔴 DB CREATE ERROR:", err.message);

    if (err.code === "ER_DUP_ENTRY") {
      throw new Error("Subdistrict already exists in this district");
    }

    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      throw new Error("Invalid district_id");
    }

    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Get subdistricts by district
 */
export async function getSubdistrictsByDistrict(district_id, databaseOrDb = DEFAULT_DB) {
  if (!district_id) {
    throw new Error("district_id is required");
  }

  const conn = await resolveConnection(databaseOrDb);

  try {
    const [rows] = await conn.query(
      `SELECT subdistrict_id, subdistrict, district_id
       FROM subdistricts
       WHERE district_id = ?
       ORDER BY subdistrict`,
      [district_id],
    );

    return rows;
  } finally {
    conn.release();
  }
}

/**
 * Update subdistrict
 */
export async function updateSubdistrict(id, name, databaseOrDb = DEFAULT_DB) {
  if (!id) {
    throw new Error("id is required");
  }

  if (!name || typeof name !== "string" || !name.trim()) {
    throw new Error("subdistrict is required");
  }

  const cleanName = name.trim();
  const conn = await resolveConnection(databaseOrDb);

  try {
    const [result] = await conn.query(`UPDATE subdistricts SET subdistrict = ? WHERE subdistrict_id = ?`, [
      cleanName,
      id,
    ]);

    if (result.affectedRows === 0) {
      throw new Error("Subdistrict not found");
    }

    return true;
  } finally {
    conn.release();
  }
}

/**
 * Delete subdistrict
 */
export async function deleteSubdistrict(id, databaseOrDb = DEFAULT_DB) {
  if (!id) {
    throw new Error("id is required");
  }

  const conn = await resolveConnection(databaseOrDb);

  try {
    const [result] = await conn.query(`DELETE FROM subdistricts WHERE subdistrict_id = ?`, [id]);

    if (result.affectedRows === 0) {
      throw new Error("Subdistrict not found");
    }

    return true;
  } finally {
    conn.release();
  }
}
