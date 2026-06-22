//routes/APP4/view_daily.js

import { Router } from "express";
import viewDaily from "../../models/APP4/view_daily.js";
import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";
import { sendSuccess, sendError } from "../../core/response.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP4;

const router = Router();

/**
 * 📋 VIEW DAILY SCHEDULE
 * GET /view-daily/:id_unit
 */
router.get("/view-daily/:id_unit", programDatabaseMiddleware, async (req, res) => {
  const id_unit = Number(req.params.id_unit);

  if (!id_unit) {
    return sendError(res, {
      status: 400,
      code: "INVALID_UNIT_ID",
      message: "id_unit is required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    const data = await viewDaily.view(databaseName, id_unit, req.program);

    return sendSuccess(res, {
      code: "DAILY_SCHEDULE_VIEW",
      message: "Daily schedule retrieved successfully",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "DAILY_SCHEDULE_VIEW_FAILED",
      message: err.message,
    });
  }
});

/**
 * 📅 GET UNIQUE SCHEDULE DATES (COMBOBOX)
 * GET /view-daily/:id_unit/dates
 */
router.get("/view-daily/:id_unit/dates", programDatabaseMiddleware, async (req, res) => {
  const id_unit = Number(req.params.id_unit);

  if (!id_unit) {
    return sendError(res, {
      status: 400,
      code: "INVALID_UNIT_ID",
      message: "id_unit is required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    const data = await viewDaily.getScheduleDates(databaseName, id_unit, req.program);

    return sendSuccess(res, {
      code: "DAILY_SCHEDULE_DATES",
      message: "Schedule dates retrieved successfully",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "DAILY_SCHEDULE_DATES_FAILED",
      message: err.message,
    });
  }
});

/**
 * 📋 VIEW DAILY SCHEDULE BY DATE
 * GET /view-daily/:id_unit/date/:schedule_date
 */
router.get("/view-daily/:id_unit/date/:schedule_date", programDatabaseMiddleware, async (req, res) => {
  const id_unit = Number(req.params.id_unit);
  const schedule_date = req.params.schedule_date;

  if (!id_unit) {
    return sendError(res, {
      status: 400,
      code: "INVALID_UNIT_ID",
      message: "id_unit is required",
    });
  }

  if (!schedule_date) {
    return sendError(res, {
      status: 400,
      code: "INVALID_DATE",
      message: "schedule_date is required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    const data = await viewDaily.viewByDate(databaseName, id_unit, req.program, schedule_date);

    return sendSuccess(res, {
      code: "DAILY_SCHEDULE_BY_DATE",
      message: "Daily schedule retrieved successfully",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "DAILY_SCHEDULE_BY_DATE_FAILED",
      message: err.message,
    });
  }
});

export default router;
