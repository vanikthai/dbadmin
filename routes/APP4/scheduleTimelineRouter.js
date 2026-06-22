import express from "express";
import dailySchedule from "../../models/APP4/dailySchedule.js";
import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";
import { sendSuccess, sendError } from "../../core/response.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP4;

const router = express.Router();

/* ============================================================
   📅 TIMELINE TODAY
============================================================ */

router.get("/timeline/today", programDatabaseMiddleware, async (req, res) => {
  try {
    const databaseName = DEFAULT_DB;

    // ป้องกัน timezone bug
    const today = new Date().toLocaleDateString("sv-SE");

    const data = await dailySchedule.findByDate(databaseName, today, req.program);

    return sendSuccess(res, {
      code: "TIMELINE_TODAY",
      message: "Today schedule retrieved",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "TIMELINE_TODAY_FAILED",
      message: err.message,
    });
  }
});

/* ============================================================
   📅 TIMELINE BY DATE
============================================================ */

router.get("/timeline/date/:date", programDatabaseMiddleware, async (req, res) => {
  const date = req.params.date;

  // ตรวจ format วันที่
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return sendError(res, {
      status: 400,
      code: "INVALID_DATE",
      message: "Date must be in format YYYY-MM-DD",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    const data = await dailySchedule.findByDate(databaseName, date, req.program);

    return sendSuccess(res, {
      code: "TIMELINE_DATE",
      message: "Schedule retrieved",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "TIMELINE_DATE_FAILED",
      message: err.message,
    });
  }
});

export default router;
