/**
 * 📄 File: services/districtService.js
 */

import { getDB } from "../../config/database.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP5;

/**
 * Resolve DB connection (เหมือน provinceService)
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
 * Create district
 */
export async function createDistrict(name, province_id, databaseOrDb = DEFAULT_DB) {
  if (!name || typeof name !== "string" || !name.trim()) {
    throw new Error("district is required");
  }

  if (!province_id) {
    throw new Error("province_id is required");
  }

  const cleanName = name.trim();
  const conn = await resolveConnection(databaseOrDb);

  try {
    const [res] = await conn.query(`INSERT INTO districts (district, province_id) VALUES (?, ?)`, [
      cleanName,
      province_id,
    ]);

    return {
      id: res.insertId,
      district: cleanName,
      province_id,
    };
  } catch (err) {
    console.error("🔴 DB CREATE ERROR:", err.message);

    if (err.code === "ER_DUP_ENTRY") {
      throw new Error("District already exists in this province");
    }

    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      throw new Error("Invalid province_id");
    }

    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Get districts by province
 */
export async function getDistrictsByProvince(province_id, databaseOrDb = DEFAULT_DB) {
  if (!province_id) {
    throw new Error("province_id is required");
  }

  const conn = await resolveConnection(databaseOrDb);

  try {
    const [rows] = await conn.query(
      `SELECT district_id, district, province_id 
       FROM districts
       WHERE province_id = ?
       ORDER BY district`,
      [province_id],
    );

    return rows;
  } finally {
    conn.release();
  }
}

/**
 * Update district
 */
export async function updateDistrict(id, name, databaseOrDb = DEFAULT_DB) {
  if (!id) {
    throw new Error("id is required");
  }

  if (!name || typeof name !== "string" || !name.trim()) {
    throw new Error("district is required");
  }

  const cleanName = name.trim();
  const conn = await resolveConnection(databaseOrDb);

  try {
    const [result] = await conn.query(`UPDATE districts SET district = ? WHERE district_id = ?`, [cleanName, id]);

    if (result.affectedRows === 0) {
      throw new Error("District not found");
    }

    return true;
  } finally {
    conn.release();
  }
}

/**
 * Delete district
 */
export async function deleteDistrict(id, databaseOrDb = DEFAULT_DB) {
  if (!id) {
    throw new Error("id is required");
  }

  const conn = await resolveConnection(databaseOrDb);

  try {
    const [result] = await conn.query(`DELETE FROM districts WHERE district_id = ?`, [id]);

    if (result.affectedRows === 0) {
      throw new Error("District not found");
    }

    return true;
  } finally {
    conn.release();
  }
}
