import { Router } from "express";
import responsibleDialyReport from "../../models/APP4/responsible_dialy_report.js";
import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";
import { sendSuccess, sendError } from "../../core/response.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP4;

const router = Router();

/**
 * 📋 LIST RESPONSIBLE DAILY REPORT
 * GET /responsible-daily-report
 */

router.get("/responsible-daily-report", programDatabaseMiddleware, async (req, res) => {
  const id_unit = Number(req.query.id_unit);

  if (!id_unit) {
    return sendError(res, {
      status: 400,
      code: "INVALID_UNIT_ID",
      message: "id_unit is required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    const data = await responsibleDialyReport.list(databaseName, {
      id_unit,
      program_code: req.program?.program_code,
    });

    return sendSuccess(res, {
      code: "RESPONSIBLE_DAILY_REPORT",
      message: "Responsible daily report retrieved successfully",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "RESPONSIBLE_DAILY_REPORT_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔎 SEARCH RESPONSIBLE DAILY REPORT BY DATE
 * GET /responsible-daily-report/search
 */
router.get("/responsible-daily-report/search", programDatabaseMiddleware, async (req, res) => {
  const id_unit = Number(req.query.id_unit);

  const schedule_date =
    req.query.schedule_date && req.query.schedule_date.trim() ? req.query.schedule_date.trim() : null;

  if (!id_unit) {
    return sendError(res, {
      status: 400,
      code: "INVALID_UNIT_ID",
      message: "id_unit is required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    const data = await responsibleDialyReport.list_Date(databaseName, {
      id_unit,
      program_code: req.program?.program_code,
      schedule_date,
    });

    return sendSuccess(res, {
      code: "RESPONSIBLE_DAILY_REPORT_SEARCH",
      message: "Responsible daily report search completed",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "RESPONSIBLE_DAILY_REPORT_SEARCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * 📅 GET SCHEDULE DATE LIST
 * GET /responsible-daily-report/dates
 */
router.get("/responsible-daily-report/dates", programDatabaseMiddleware, async (req, res) => {
  const id_unit = Number(req.query.id_unit);

  if (!id_unit) {
    return sendError(res, {
      status: 400,
      code: "INVALID_UNIT_ID",
      message: "id_unit is required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    const data = await responsibleDialyReport.getScheduleDates(databaseName, {
      id_unit,
      program_code: req.program?.program_code,
    });

    return sendSuccess(res, {
      code: "RESPONSIBLE_SCHEDULE_DATES",
      message: "Schedule dates retrieved successfully",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "RESPONSIBLE_SCHEDULE_DATES_FAILED",
      message: err.message,
    });
  }
});

export default router;
