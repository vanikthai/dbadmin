/**
 * 📄  * models/APP5/villageService.js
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
 * Create village
 */
export async function createVillage(name, subdistrict_id, description = {}, databaseOrDb = DEFAULT_DB) {
  if (!name || typeof name !== "string" || !name.trim()) {
    throw new Error("village is required");
  }

  if (!subdistrict_id) {
    throw new Error("subdistrict_id is required");
  }

  const cleanName = name.trim();

  const conn = await resolveConnection(databaseOrDb);

  try {
    const [res] = await conn.query(
      `
      INSERT INTO villages (

        village,
        subdistrict_id,
        description

      )

      VALUES (?, ?, ?)
      `,
      [cleanName, subdistrict_id, JSON.stringify(description)],
    );

    return {
      village_id: res.insertId,

      village: cleanName,

      subdistrict_id,

      description,
    };
  } catch (err) {
    console.error("🔴 DB CREATE ERROR:", err.message);

    if (err.code === "ER_DUP_ENTRY") {
      throw new Error("Village already exists in this subdistrict");
    }

    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      throw new Error("Invalid subdistrict_id");
    }

    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Get villages by subdistrict
 */
export async function getVillagesBySubdistrict(subdistrict_id, databaseOrDb = DEFAULT_DB) {
  if (!subdistrict_id) {
    throw new Error("subdistrict_id is required");
  }

  const conn = await resolveConnection(databaseOrDb);

  try {
    const [rows] = await conn.query(
      `SELECT *
       FROM villages
       WHERE subdistrict_id = ?
       ORDER BY village`,
      [subdistrict_id],
    );

    return rows;
  } finally {
    conn.release();
  }
}

/**
 * Search villages by village name (LIKE)
 */
export async function searchVillages(keyword, databaseOrDb = DEFAULT_DB) {
  if (!keyword || typeof keyword !== "string" || !keyword.trim()) {
    throw new Error("keyword is required");
  }

  const cleanKeyword = keyword.trim();

  const conn = await resolveConnection(databaseOrDb);

  try {
    const [rows] = await conn.query(
      `
      SELECT *

      FROM villages

      WHERE village LIKE ?

      ORDER BY village ASC
      `,
      [`%${cleanKeyword}%`],
    );

    return rows;
  } finally {
    conn.release();
  }
}

/**
 * Update village
 */
export async function updateVillage(id, name, description = {}, databaseOrDb = DEFAULT_DB) {
  if (!id) {
    throw new Error("id is required");
  }

  if (!name || typeof name !== "string" || !name.trim()) {
    throw new Error("village is required");
  }

  const cleanName = name.trim();

  const conn = await resolveConnection(databaseOrDb);

  try {
    const [result] = await conn.query(
      `
      UPDATE villages

      SET

        village = ?,
        description = ?

      WHERE village_id = ?
      `,
      [cleanName, JSON.stringify(description), id],
    );

    if (result.affectedRows === 0) {
      throw new Error("Village not found");
    }

    return true;
  } finally {
    conn.release();
  }
}

/**
 * Delete village
 */
export async function deleteVillage(id, databaseOrDb = DEFAULT_DB) {
  if (!id) {
    throw new Error("id is required");
  }

  const conn = await resolveConnection(databaseOrDb);

  try {
    const [result] = await conn.query(`DELETE FROM villages WHERE village_id = ?`, [id]);

    if (result.affectedRows === 0) {
      throw new Error("Village not found");
    }

    return true;
  } finally {
    conn.release();
  }
}
