/**
 * 📄 File: database/schema/APP5/inittables.js
 * Program: APP5
 *
 * Responsibility:
 * - Initialize all tables for APP5 program
 * - Central schema orchestrator
 * - Idempotent (safe to run multiple times)
 */

import { notify } from "../../../core/notifier.js";

import { initLocationSchema } from "./location.js";
import { initLocationMasterSchema } from "./locationMaster.js";
import { initLocationReportSchema } from "./location_report.js";

/**
 * Initialize all APP5 tables
 * @param {string} databaseName
 */
export async function initTables(databaseName) {
  if (!databaseName || typeof databaseName !== "string") {
    throw new Error("Database name is required");
  }

  try {
    // ✅ run ทีละตัว (เสถียรกว่า)
    await initLocationSchema(databaseName);
    await initLocationMasterSchema(databaseName);
    await initLocationReportSchema(databaseName);

    notify({
      type: "success",
      code: "APP5_SCHEMA_ALL_READY",
      message: `All APP5 tables ready in ${databaseName}`,
      data: { database: databaseName },
      target: "all",
    });

    return true;
  } catch (err) {
    notify({
      type: "error",
      code: "APP5_SCHEMA_INIT_FAILED",
      message: err.message,
      data: { database: databaseName },
      target: "all",
    });

    throw err;
  }
}
