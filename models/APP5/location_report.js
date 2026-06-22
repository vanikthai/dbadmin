/**
 * 📄 File: models/APP5/location_report.js
 * Program: APP5
 */

import { getDB } from "../../config/database.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP5;

/**
 * Resolve DB connection
 */
async function resolveConnection(databaseOrDb = DEFAULT_DB) {
  let conn;

  // =====================================
  // DATABASE NAME
  // =====================================
  if (typeof databaseOrDb === "string") {
    const databaseName = databaseOrDb;

    if (!/^[a-zA-Z0-9_]+$/.test(databaseName)) {
      throw new Error("Invalid database name");
    }

    const pool = getDB();

    conn = await pool.getConnection();

    await conn.query("USE ??", [databaseName]);

    // =====================================
    // CONNECTION OBJECT
    // =====================================
  } else if (databaseOrDb && typeof databaseOrDb.getConnection === "function") {
    conn = await databaseOrDb.getConnection();
  } else {
    throw new Error("Invalid database connection");
  }

  return conn;
}
/**
 * =========================================
 * DAILY VILLAGE REPORT
 * =========================================
 */
export async function getDailyVillageReport(subdistrict_id, report_date, databaseOrDb = DEFAULT_DB) {
  // =====================================
  // VALIDATE
  // =====================================
  if (!subdistrict_id) {
    throw new Error("subdistrict_id is required");
  }

  if (!report_date) {
    throw new Error("report_date is required");
  }

  // =====================================
  // CONNECTION
  // =====================================
  const conn = await resolveConnection(databaseOrDb);

  try {
    // ===================================
    // LOAD CHECKPOINTS
    // ===================================
    const [checkpointRows] = await conn.query(`
        SELECT
          checkpoint_id,
          checkpoint
        FROM checkpoints
        ORDER BY checkpoint_id ASC
      `);

    // ===================================
    // BUILD DYNAMIC COLUMNS
    // ===================================
    const dynamicColumns = checkpointRows
      .map((cp) => {
        return `
            SUM(
              CASE
                WHEN lr.checkpoint_id = ${cp.checkpoint_id}
                THEN 1
                ELSE 0
              END
            ) AS \`${cp.checkpoint}\`
          `;
      })
      .join(",");

    // ===================================
    // FINAL SQL
    // ===================================
    const sql = `
      SELECT

        lr.village_id,

        JSON_UNQUOTE(
          JSON_EXTRACT(
            lr.description,
            '$.village'
          )
        ) AS village_name,

        ${dynamicColumns},

        COUNT(
          DISTINCT lr.location_id
        ) AS total_locations

      FROM location_reports lr

      LEFT JOIN checkpoints cp
        ON cp.checkpoint_id =
           lr.checkpoint_id

      WHERE lr.subdistrict_id = ?
      AND lr.report_date = ?

      GROUP BY
        lr.village_id,
        village_name

      ORDER BY
        lr.village_id ASC
    `;

    console.log("=================================");
    console.log("📊 DAILY REPORT SQL");
    console.log(sql);
    console.log("=================================");

    const [rows] = await conn.query(sql, [subdistrict_id, report_date]);

    return rows;
  } finally {
    // ===================================
    // RELEASE
    // ===================================
    conn.release();
  }
}
/**
 * =========================================
 * MONTHLY VILLAGE REPORT
 * =========================================
 
 */
export async function getMonthlyVillageReport(subdistrict_id, year, month, databaseOrDb = DEFAULT_DB) {
  // =====================================
  // VALIDATE
  // =====================================
  if (!subdistrict_id) {
    throw new Error("subdistrict_id is required");
  }

  if (!year) {
    throw new Error("year is required");
  }

  if (!month) {
    throw new Error("month is required");
  }

  // =====================================
  // CONNECTION
  // =====================================
  const conn = await resolveConnection(databaseOrDb);

  try {
    // ===================================
    // LOAD CHECKPOINTS
    // ===================================
    const [checkpointRows] = await conn.query(`
        SELECT
          checkpoint_id,
          checkpoint
        FROM checkpoints
        ORDER BY checkpoint_id ASC
      `);

    // ===================================
    // BUILD DYNAMIC COLUMNS
    // ===================================
    const dynamicColumns = checkpointRows
      .map((cp) => {
        return `
            SUM(
              CASE
                WHEN lr.checkpoint_id = ${cp.checkpoint_id}
                THEN 1
                ELSE 0
              END
            ) AS \`${cp.checkpoint}\`
          `;
      })
      .join(",");

    // ===================================
    // FINAL SQL
    // ===================================
    const sql = `
      SELECT

        lr.village_id,

        JSON_UNQUOTE(
          JSON_EXTRACT(
            lr.description,
            '$.village'
          )
        ) AS village_name,

        ${dynamicColumns},

        COUNT(
          DISTINCT lr.location_id
        ) AS total_locations

      FROM location_reports lr

      LEFT JOIN checkpoints cp
        ON cp.checkpoint_id =
           lr.checkpoint_id

      WHERE lr.subdistrict_id = ?
      AND YEAR(lr.report_date) = ?
      AND MONTH(lr.report_date) = ?

      GROUP BY
        lr.village_id,
        village_name

      ORDER BY
        lr.village_id ASC
    `;

    console.log("=================================");
    console.log("📊 MONTHLY REPORT SQL");
    console.log(sql);
    console.log("=================================");

    const [rows] = await conn.query(sql, [subdistrict_id, year, month]);

    return rows;
  } finally {
    // ===================================
    // RELEASE
    // ===================================
    conn.release();
  }
}
/**
 * =========================================
 * DAILY SUBDISTRICT REPORT
 * =========================================
 */
export async function getDailySubdistrictReport(district_id, report_date, databaseOrDb = DEFAULT_DB) {
  // =====================================
  // VALIDATE
  // =====================================
  if (!district_id) {
    throw new Error("district_id is required");
  }

  if (!report_date) {
    throw new Error("report_date is required");
  }

  // =====================================
  // CONNECTION
  // =====================================
  const conn = await resolveConnection(databaseOrDb);

  try {
    // ===================================
    // LOAD CHECKPOINTS
    // ===================================
    const [checkpointRows] = await conn.query(`
        SELECT
          checkpoint_id,
          checkpoint
        FROM checkpoints
        ORDER BY checkpoint_id ASC
      `);

    // ===================================
    // BUILD DYNAMIC COLUMNS
    // ===================================
    const dynamicColumns = checkpointRows
      .map((cp) => {
        return `
            SUM(
              CASE
                WHEN lr.checkpoint_id = ${cp.checkpoint_id}
                THEN 1
                ELSE 0
              END
            ) AS \`${cp.checkpoint}\`
          `;
      })
      .join(",");

    // ===================================
    // FINAL SQL
    // ===================================
    const sql = `
      SELECT

        lr.subdistrict_id,

        JSON_UNQUOTE(
          JSON_EXTRACT(
            lr.description,
            '$.subdistrict'
          )
        ) AS subdistrict_name,

        ${dynamicColumns},

        COUNT(
          DISTINCT lr.location_id
        ) AS total_locations

      FROM location_reports lr

      LEFT JOIN checkpoints cp
        ON cp.checkpoint_id =
           lr.checkpoint_id

      WHERE lr.district_id = ?
      AND lr.report_date = ?

      GROUP BY
        lr.subdistrict_id,
        subdistrict_name

      ORDER BY
        lr.subdistrict_id ASC
    `;

    console.log("=================================");
    console.log("📊 DAILY SUBDISTRICT REPORT SQL");
    console.log(sql);
    console.log("=================================");

    const [rows] = await conn.query(sql, [district_id, report_date]);

    return rows;
  } finally {
    // ===================================
    // RELEASE
    // ===================================
    conn.release();
  }
}

/**
 * =========================================
 * MONTHLY SUBDISTRICT REPORT
 * =========================================
 * - month
 */
export async function getMonthlySubdistrictReport(district_id, year, month, databaseOrDb = DEFAULT_DB) {
  // =====================================
  // VALIDATE
  // =====================================
  if (!district_id) {
    throw new Error("district_id is required");
  }

  if (!year) {
    throw new Error("year is required");
  }

  if (!month) {
    throw new Error("month is required");
  }

  // =====================================
  // CONNECTION
  // =====================================
  const conn = await resolveConnection(databaseOrDb);

  try {
    // ===================================
    // LOAD CHECKPOINTS
    // ===================================
    const [checkpointRows] = await conn.query(`
        SELECT
          checkpoint_id,
          checkpoint
        FROM checkpoints
        ORDER BY checkpoint_id ASC
      `);

    // ===================================
    // BUILD DYNAMIC COLUMNS
    // ===================================
    const dynamicColumns = checkpointRows
      .map((cp) => {
        return `
            SUM(
              CASE
                WHEN lr.checkpoint_id = ${cp.checkpoint_id}
                THEN 1
                ELSE 0
              END
            ) AS \`${cp.checkpoint}\`
          `;
      })
      .join(",");

    // ===================================
    // FINAL SQL
    // ===================================
    const sql = `
      SELECT

        lr.subdistrict_id,

        JSON_UNQUOTE(
          JSON_EXTRACT(
            lr.description,
            '$.subdistrict'
          )
        ) AS subdistrict_name,

        ${dynamicColumns},

        COUNT(
          DISTINCT lr.location_id
        ) AS total_locations

      FROM location_reports lr

      LEFT JOIN checkpoints cp
        ON cp.checkpoint_id =
           lr.checkpoint_id

      WHERE lr.district_id = ?
      AND YEAR(lr.report_date) = ?
      AND MONTH(lr.report_date) = ?

      GROUP BY
        lr.subdistrict_id,
        subdistrict_name

      ORDER BY
        lr.subdistrict_id ASC
    `;

    console.log("=================================");
    console.log("📊 MONTHLY SUBDISTRICT REPORT SQL");
    console.log(sql);
    console.log("=================================");

    const [rows] = await conn.query(sql, [district_id, year, month]);

    return rows;
  } finally {
    // ===================================
    // RELEASE
    // ===================================
    conn.release();
  }
}
/**
 * =========================================
 * DAILY DISTRICT REPORT
 * =========================================
 */
export async function getDailyDistrictReport(province_id, report_date, databaseOrDb = DEFAULT_DB) {
  // =====================================
  // VALIDATE
  // =====================================
  if (!province_id) {
    throw new Error("province_id is required");
  }

  if (!report_date) {
    throw new Error("report_date is required");
  }

  // =====================================
  // CONNECTION
  // =====================================
  const conn = await resolveConnection(databaseOrDb);

  try {
    // ===================================
    // LOAD CHECKPOINTS
    // ===================================
    const [checkpointRows] = await conn.query(`
        SELECT
          checkpoint_id,
          checkpoint
        FROM checkpoints
        ORDER BY checkpoint_id ASC
      `);

    // ===================================
    // BUILD DYNAMIC COLUMNS
    // ===================================
    const dynamicColumns = checkpointRows
      .map((cp) => {
        return `
            SUM(
              CASE
                WHEN lr.checkpoint_id = ${cp.checkpoint_id}
                THEN 1
                ELSE 0
              END
            ) AS \`${cp.checkpoint}\`
          `;
      })
      .join(",");

    // ===================================
    // FINAL SQL
    // ===================================
    const sql = `
      SELECT

        lr.district_id,

        JSON_UNQUOTE(
          JSON_EXTRACT(
            lr.description,
            '$.district'
          )
        ) AS district_name,

        ${dynamicColumns},

        COUNT(
          DISTINCT lr.location_id
        ) AS total_locations

      FROM location_reports lr

      LEFT JOIN checkpoints cp
        ON cp.checkpoint_id =
           lr.checkpoint_id

      WHERE lr.province_id = ?
      AND lr.report_date = ?

      GROUP BY
        lr.district_id,
        district_name

      ORDER BY
        lr.district_id ASC
    `;

    console.log("=================================");
    console.log("📊 DAILY DISTRICT REPORT SQL");
    console.log(sql);
    console.log("=================================");

    const [rows] = await conn.query(sql, [province_id, report_date]);

    return rows;
  } finally {
    // ===================================
    // RELEASE
    // ===================================
    conn.release();
  }
}

/**
 * =========================================
 * MONTHLY DISTRICT REPORT
 * =========================================
 *
 */
export async function getMonthlyDistrictReport(province_id, year, month, databaseOrDb = DEFAULT_DB) {
  // =====================================
  // VALIDATE
  // =====================================
  if (!province_id) {
    throw new Error("province_id is required");
  }

  if (!year) {
    throw new Error("year is required");
  }

  if (!month) {
    throw new Error("month is required");
  }

  // =====================================
  // CONNECTION
  // =====================================
  const conn = await resolveConnection(databaseOrDb);

  try {
    // ===================================
    // LOAD CHECKPOINTS
    // ===================================
    const [checkpointRows] = await conn.query(`
        SELECT
          checkpoint_id,
          checkpoint
        FROM checkpoints
        ORDER BY checkpoint_id ASC
      `);

    // ===================================
    // BUILD DYNAMIC COLUMNS
    // ===================================
    const dynamicColumns = checkpointRows
      .map((cp) => {
        return `
            SUM(
              CASE
                WHEN lr.checkpoint_id = ${cp.checkpoint_id}
                THEN 1
                ELSE 0
              END
            ) AS \`${cp.checkpoint}\`
          `;
      })
      .join(",");

    // ===================================
    // FINAL SQL
    // ===================================
    const sql = `
      SELECT

        lr.district_id,

        JSON_UNQUOTE(
          JSON_EXTRACT(
            lr.description,
            '$.district'
          )
        ) AS district_name,

        ${dynamicColumns},

        COUNT(
          DISTINCT lr.location_id
        ) AS total_locations

      FROM location_reports lr

      LEFT JOIN checkpoints cp
        ON cp.checkpoint_id =
           lr.checkpoint_id

      WHERE lr.province_id = ?
      AND YEAR(lr.report_date) = ?
      AND MONTH(lr.report_date) = ?

      GROUP BY
        lr.district_id,
        district_name

      ORDER BY
        lr.district_id ASC
    `;

    console.log("=================================");
    console.log("📊 MONTHLY DISTRICT REPORT SQL");
    console.log(sql);
    console.log("=================================");

    const [rows] = await conn.query(sql, [province_id, year, month]);

    return rows;
  } finally {
    // ===================================
    // RELEASE
    // ===================================
    conn.release();
  }
}
