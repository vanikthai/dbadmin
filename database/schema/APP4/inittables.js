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

import { initDailyScheduleSchema } from "./dailySchedule.js";
import { initDailyScheduleChairpersonsSchema } from "./dailyScheduleChairpersons.js";
import { initDailyScheduleParticipantsSchema } from "./dailyScheduleParticipants.js";
import { initScheduleTemplatesSchema } from "./scheduleTemplates.js";
import { initResponsibleDepartmentsReportSchema } from "./responsibleDepartmentsReport.js";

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
    await initDailyScheduleSchema(databaseName);
    await initDailyScheduleChairpersonsSchema(databaseName);
    await initDailyScheduleParticipantsSchema(databaseName);
    await initScheduleTemplatesSchema(databaseName);
    await initResponsibleDepartmentsReportSchema(databaseName);

    // future
    // await initProgramsSchema(databaseName);
    // await initLogsSchema(databaseName);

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