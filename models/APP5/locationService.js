/**
 * 📄 models/APP5/locationService.js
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
 * Create location
 */
/**
 * Create location
 */
export async function createLocation(payload = {}, databaseOrDb = DEFAULT_DB) {
  console.log("=================================");
  console.log("📥 createLocation()");
  console.log("📦 PAYLOAD:", payload);
  console.log("=================================");

  const {
    namepoint,

    checkpoint_id = null,

    village_id = null,

    subdistrict_id = null,
    district_id = null,
    province_id = null,

    latitude = null,
    longitude = null,

    image_path = null,

    description = {},
  } = payload;

  if (!namepoint || typeof namepoint !== "string" || !namepoint.trim()) {
    throw new Error("namepoint is required");
  }

  /* =====================================
     CLEAN VALUES
  ===================================== */

  const cleanNamepoint = namepoint.trim();

  const cleanCheckpointId =
    checkpoint_id !== undefined && checkpoint_id !== null && checkpoint_id !== "" ? Number(checkpoint_id) : null;

  const cleanLatitude = latitude !== undefined && latitude !== null && latitude !== "" ? Number(latitude) : null;

  const cleanLongitude = longitude !== undefined && longitude !== null && longitude !== "" ? Number(longitude) : null;

  console.log("=================================");
  console.log("🧹 CLEAN VALUES");
  console.log("Namepoint :", cleanNamepoint);
  console.log("Checkpoint:", cleanCheckpointId);
  console.log("Village ID:", village_id);
  console.log("Subdistrict ID:", subdistrict_id);
  console.log("District ID:", district_id);
  console.log("Province ID:", province_id);
  console.log("Latitude :", cleanLatitude);
  console.log("Longitude:", cleanLongitude);
  console.log("Image Path:", image_path);
  console.log("Description:", description);
  console.log("=================================");

  const conn = await resolveConnection(databaseOrDb);

  try {
    console.log("=================================");
    console.log("📌 DB CONNECTION");
    console.log("Database:", conn.config?.database || "unknown");
    console.log("=================================");

    const sql = `
      INSERT INTO locations (

        namepoint,
        checkpoint_id,
        village_id,

        subdistrict_id,
        district_id,
        province_id,

        latitude,
        longitude,

        image_path,

        description

      )

      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      cleanNamepoint,

      cleanCheckpointId,

      village_id,

      subdistrict_id,
      district_id,
      province_id,

      cleanLatitude,
      cleanLongitude,

      image_path,

      JSON.stringify(description),
    ];

    console.log("=================================");
    console.log("📝 SQL INSERT");
    console.log(sql);
    console.log("📦 VALUES:", values);
    console.log("=================================");

    const [res] = await conn.query(sql, values);

    console.log("=================================");
    console.log("✅ INSERT SUCCESS");
    console.log("Insert ID:", res.insertId);
    console.log("Affected Rows:", res.affectedRows);
    console.log("=================================");

    const result = {
      location_id: res.insertId,

      namepoint: cleanNamepoint,

      checkpoint_id: cleanCheckpointId,

      village_id,

      subdistrict_id,
      district_id,
      province_id,

      latitude: cleanLatitude,

      longitude: cleanLongitude,

      image_path,

      description,
    };

    console.log("=================================");
    console.log("📤 RETURN RESULT");
    console.log(result);
    console.log("=================================");

    return result;
  } catch (err) {
    console.error("=================================");
    console.error("🔴 DB CREATE ERROR");
    console.error("Message:", err.message);
    console.error("Code:", err.code);
    console.error("SQL State:", err.sqlState);
    console.error("SQL Message:", err.sqlMessage);
    console.error("=================================");

    if (err.code === "ER_DUP_ENTRY") {
      throw new Error("Location already exists");
    }

    throw err;
  } finally {
    console.log("=================================");
    console.log("🔌 RELEASE CONNECTION");
    console.log("=================================");

    conn.release();
  }
}
/**
 * Get all locations
 */
export async function getLocations(databaseOrDb = DEFAULT_DB) {
  const conn = await resolveConnection(databaseOrDb);

  try {
    const [rows] = await conn.query(
      `
        SELECT *

        FROM locations

        ORDER BY created_at DESC
        `,
    );

    return rows;
  } finally {
    conn.release();
  }
}

/**
 * Search locations by namepoint
 */
export async function searchLocations(
  keyword,

  databaseOrDb = DEFAULT_DB,
) {
  if (!keyword || typeof keyword !== "string" || !keyword.trim()) {
    throw new Error("keyword is required");
  }

  const cleanKeyword = keyword.trim();

  const conn = await resolveConnection(databaseOrDb);

  try {
    const [rows] = await conn.query(
      `
        SELECT *
        FROM locations
        WHERE namepoint LIKE ?
        ORDER BY namepoint ASC
        `,

      [`%${cleanKeyword}%`],
    );

    return rows;
  } finally {
    conn.release();
  }
}

/**
 * Search nearby locations
 */
export async function searchLocationsNearby(
  latitude,
  longitude,

  radiusKm = 1,

  databaseOrDb = DEFAULT_DB,
) {
  if (latitude === undefined || longitude === undefined) {
    throw new Error("latitude and longitude are required");
  }

  const lat = Number(latitude);
  const lng = Number(longitude);

  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    throw new Error("latitude and longitude must be numbers");
  }

  const conn = await resolveConnection(databaseOrDb);

  try {
    const [rows] = await conn.query(
      `
        SELECT
          *,

          (
            ST_Distance_Sphere(
              point(longitude, latitude),
              point(?, ?)
            ) / 1000
          ) AS distance_km

        FROM locations

        WHERE (
          ST_Distance_Sphere(
            point(longitude, latitude),
            point(?, ?)
          ) / 1000
        ) <= ?

        ORDER BY distance_km ASC
      `,

      [lng, lat, lng, lat, radiusKm],
    );

    return rows;
  } finally {
    conn.release();
  }
}

/**
 * Search locations by village_id
 */
export async function searchLocationsByVillageId(
  villageId,

  databaseOrDb = DEFAULT_DB,
) {
  if (!villageId) {
    throw new Error("villageId is required");
  }

  const conn = await resolveConnection(databaseOrDb);

  try {
    const [rows] = await conn.query(
      `
                SELECT *
                FROM locations
                WHERE village_id = ?
                ORDER BY namepoint ASC
            `,

      [Number(villageId)],
    );

    return Array.isArray(rows) ? rows : [];
  } catch (err) {
    console.error("❌ searchLocationsByVillageId ERROR:");

    console.error(err);

    throw err;
  } finally {
    // ===== release safely =====
    if (conn && typeof conn.release === "function") {
      conn.release();
    }
  }
}

/**
 * Search locations by subdistrict_id
 */
export async function searchLocationsBySubdistrictId(
  subdistrictId,

  databaseOrDb = DEFAULT_DB,
) {
  if (!subdistrictId) {
    throw new Error("subdistrictId is required");
  }

  const conn = await resolveConnection(databaseOrDb);

  try {
    const [rows] = await conn.query(
      `
        SELECT *
        FROM locations
        WHERE subdistrict_id = ?
        ORDER BY namepoint ASC
      `,
      [subdistrictId],
    );

    return rows;
  } finally {
    conn.release();
  }
}
/**
 * Update location
 */
export async function updateLocation(id, payload = {}, databaseOrDb = DEFAULT_DB) {
  if (!id) {
    throw new Error("id is required");
  }

  const {
    namepoint,

    checkpoint_id = null,

    village_id = null,

    subdistrict_id = null,
    district_id = null,
    province_id = null,

    latitude,
    longitude,

    image_path = null,

    description = {},
  } = payload;

  if (!namepoint || typeof namepoint !== "string" || !namepoint.trim()) {
    throw new Error("namepoint is required");
  }

  const cleanNamepoint = namepoint.trim();

  const cleanCheckpointId =
    checkpoint_id !== undefined && checkpoint_id !== null && checkpoint_id !== "" ? Number(checkpoint_id) : null;

  const cleanLatitude = latitude !== undefined && latitude !== null && latitude !== "" ? Number(latitude) : null;

  const cleanLongitude = longitude !== undefined && longitude !== null && longitude !== "" ? Number(longitude) : null;

  const conn = await resolveConnection(databaseOrDb);

  try {
    const [result] = await conn.query(
      `
        UPDATE locations

        SET

          namepoint = ?,

          checkpoint_id = ?,

          village_id = ?,

          subdistrict_id = ?,
          district_id = ?,
          province_id = ?,

          latitude = ?,
          longitude = ?,

          image_path = ?,

          description = ?

        WHERE location_id = ?
        `,

      [
        cleanNamepoint,

        cleanCheckpointId,

        village_id,

        subdistrict_id,
        district_id,
        province_id,

        cleanLatitude,
        cleanLongitude,

        image_path,

        JSON.stringify(description),

        id,
      ],
    );

    if (result.affectedRows === 0) {
      throw new Error("Location not found");
    }

    return true;
  } finally {
    conn.release();
  }
}

/**
 * Delete location
 */
export async function deleteLocation(
  id,

  databaseOrDb = DEFAULT_DB,
) {
  if (!id) {
    throw new Error("id is required");
  }

  const conn = await resolveConnection(databaseOrDb);

  try {
    const [result] = await conn.query(
      `
        DELETE FROM locations

        WHERE location_id = ?
        `,

      [id],
    );

    if (result.affectedRows === 0) {
      throw new Error("Location not found");
    }

    return true;
  } finally {
    conn.release();
  }
}
/**
 * Update location image path
 */
export async function updateLocationImagePath(id, imagePath, databaseOrDb = DEFAULT_DB) {
  if (!id) {
    throw new Error("id is required");
  }

  if (!imagePath) {
    throw new Error("imagePath is required");
  }

  const conn = await resolveConnection(databaseOrDb);

  try {
    const [result] = await conn.query(
      `
        UPDATE locations
        SET image_path = ?
        WHERE location_id = ?
      `,
      [imagePath, id],
    );

    console.log("✅ UPDATE RESULT:", result);

    if (result.affectedRows === 0) {
      throw new Error("Location not found");
    }

    return true;
  } finally {
    conn.release();
  }
}
/**
 * Update location updated_at
 * and sync daily report snapshot
 */
export async function touchLocationUpdatedAt(location_id, description = {}, databaseOrDb = DEFAULT_DB) {
  // =========================================================
  // VALIDATE
  // =========================================================
  if (!location_id) {
    throw new Error("location_id is required");
  }

  // =========================================================
  // CONNECTION
  // =========================================================
  const conn = await resolveConnection(databaseOrDb);

  try {
    // =======================================================
    // GET CURRENT LOCATION
    // =======================================================
    const [rows] = await conn.query(
      `
        SELECT *
        FROM locations
        WHERE location_id = ?

        LIMIT 1
      `,
      [location_id],
    );

    // =======================================================
    // NOT FOUND
    // =======================================================
    if (!rows.length) {
      throw new Error("Location not found");
    }

    const location = rows[0];

    // =======================================================
    // UPDATE LOCATION
    // =======================================================
    const [result] = await conn.query(
      `
        UPDATE locations

        SET
          updated_at = CURRENT_TIMESTAMP,
          description = ?

        WHERE location_id = ?
      `,

      [JSON.stringify(description), location_id],
    );

    // =======================================================
    // UPDATE FAILED
    // =======================================================
    if (result.affectedRows === 0) {
      throw new Error("Location update failed");
    }

    // =======================================================
    // UPSERT DAILY REPORT
    // =======================================================
    await conn.query(
      `
        INSERT INTO location_reports (

          location_id,
          report_date,
          namepoint,
          checkpoint_id,
          village_id,
          subdistrict_id,
          district_id,
          province_id,
          description

        )

        VALUES (

          ?,

          DATE(
            CONVERT_TZ(
              NOW(),
              '+00:00',
              '-07:00'
            )
          ),
          ?,
          ?,
          ?,
          ?,
          ?,
          ?,
          ?

        )

        ON DUPLICATE KEY UPDATE

          description = VALUES(description),
          created_at = CURRENT_TIMESTAMP
      `,

      [
        location.location_id,

        location.namepoint,

        location.checkpoint_id,

        location.village_id,
        location.subdistrict_id,
        location.district_id,
        location.province_id,

        JSON.stringify(description),
      ],
    );

    return true;
  } finally {
    // =======================================================
    // RELEASE
    // =======================================================
    conn.release();
  }
}
