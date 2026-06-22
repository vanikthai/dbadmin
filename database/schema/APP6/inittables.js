/**
 * 📄 File: database/schema/APP6/inittables.js
 * Program: APP6
 *
 * Responsibility:
 * - Initialize all tables for APP6 program
 * - Central schema orchestrator
 * - Idempotent (safe to run multiple times)
 */

import { notify } from "../../../core/notifier.js";

import { initChairmanSchema } from "./chairman.js";
import { initOfficerSchema } from "./officer.js";
import { initMeetingSchema } from "./meeting.js";
import { initUnitSchema } from "./unit.js";

/**
 * Initialize all APP6 tables
 * @param {string} databaseName
 */
export async function initTables(databaseName) {
  if (!databaseName || typeof databaseName !== "string") {
    throw new Error("Database name is required");
  }

  try {
    // ✅ run ทีละตัว (เสถียรกว่า)
    await initChairmanSchema(databaseName);
    await initOfficerSchema(databaseName);
    await initMeetingSchema(databaseName);
    await initUnitSchema(databaseName);

    notify({
      type: "success",
      code: "APP6_SCHEMA_ALL_READY",
      message: `All APP6 tables ready in ${databaseName}`,
      data: { database: databaseName },
      target: "all",
    });

    return true;
  } catch (err) {
    notify({
      type: "error",
      code: "APP6_SCHEMA_INIT_FAILED",
      message: err.message,
      data: { database: databaseName },
      target: "all",
    });

    throw err;
  }
}
