/**
 * 📄 File: database/schema/JS5_DBADMIN/inittables.js
 * Program: JS5_DBADMIN
 *
 * Responsibility:
 * - Initialize all tables for JS5_DBADMIN program
 * - Central schema orchestrator
 * - Idempotent (safe to run multiple times)
 */

import { notify } from "../../../core/notifier.js";

import { initUserSchema } from "./users.js";
// import { initProgramsSchema } from "./programs.js";
// import { initLogsSchema } from "./logs.js";
// import { initUnitsSchema } from "./units.js";

/**
 * Initialize all JS5_DBADMIN tables
 * @param {string} databaseName
 */
export async function initTables(databaseName) {

  if (!databaseName || typeof databaseName !== "string") {
    throw new Error("Database name is required");
  }

  try {

    const tasks = [

      // Users
      initUserSchema(databaseName),

      // Future tables
      // initProgramsSchema(databaseName),
      // initLogsSchema(databaseName),
      // initUnitsSchema(databaseName)

    ];

    await Promise.all(tasks);

    notify({
      type: "success",
      code: "JS5_SCHEMA_ALL_READY",
      message: `All JS5_DBADMIN tables ready in ${databaseName}`,
      data: { database: databaseName },
      target: "all"
    });

    return true;

  } catch (err) {

    notify({
      type: "error",
      code: "JS5_SCHEMA_INIT_FAILED",
      message: err.message,
      data: { database: databaseName },
      target: "all"
    });

    throw err;

  }

}