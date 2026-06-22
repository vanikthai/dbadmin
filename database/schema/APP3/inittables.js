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
import { initUnitSchema } from "./unit.js";
import { initUserOnlineSchema } from "./user_online.js";
import { initUserFacePhotosSchema } from "./user_face_photos.js";
import { initUserFaceEmbeddingsSchema } from "./user_face_embeddings.js";
import { initFaceLoginLogsSchema } from "./face_login_logs.js";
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
    // ✅ run ทีละตัว (เสถียรกว่า)
    await initUserSchema(databaseName);
    await initUnitSchema(databaseName);
    await initUserOnlineSchema(databaseName);
    await initUserFacePhotosSchema(databaseName);
    await initUserFaceEmbeddingsSchema(databaseName);
    await initFaceLoginLogsSchema(databaseName);

    // future
    // await initProgramsSchema(databaseName);
    // await initLogsSchema(databaseName);

    notify({
      type: "success",
      code: "JS5_SCHEMA_ALL_READY",
      message: `All JS5_DBADMIN tables ready in ${databaseName}`,
      data: { database: databaseName },
      target: "all",
    });

    return true;
  } catch (err) {
    notify({
      type: "error",
      code: "JS5_SCHEMA_INIT_FAILED",
      message: err.message,
      data: { database: databaseName },
      target: "all",
    });

    throw err;
  }
}
