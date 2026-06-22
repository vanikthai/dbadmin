/**
 * 📄 File: routes/APP5/location_report_router.js
 * Program: APP5
 */

import { Router } from "express";

import {
  getDailyVillageReport,
  getMonthlyVillageReport,
  getDailySubdistrictReport,
  getMonthlySubdistrictReport,
  getDailyDistrictReport,
  getMonthlyDistrictReport,
} from "../../models/APP5/location_report.js";

import { notify } from "../../core/notifier.js";

import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";

import { sendSuccess, sendError, createNotifyEvent } from "../../core/response.js";

const router = Router();

/**
 * =========================================================
 * DAILY VILLAGE REPORT
 * =========================================================
 *
 * GET
 * /location-report/village/daily
 *
 * query:
 * - subdistrict_id
 * - report_date
 */
router.get(
  "/location-report/village/daily",

  programDatabaseMiddleware,

  async (req, res) => {
    const subdistrict_id = Number(req.query.subdistrict_id);

    const report_date = req.query.report_date;

    try {
      // ===================================
      // VALIDATE
      // ===================================
      if (!subdistrict_id) {
        return sendError(res, {
          status: 400,

          code: "SUBDISTRICT_ID_REQUIRED",

          message: "subdistrict_id is required",
        });
      }

      if (!report_date) {
        return sendError(res, {
          status: 400,

          code: "REPORT_DATE_REQUIRED",

          message: "report_date is required",
        });
      }

      // ===================================
      // QUERY
      // ===================================
      const data = await getDailyVillageReport(
        subdistrict_id,

        report_date,
      );

      return sendSuccess(res, {
        code: "DAILY_VILLAGE_REPORT_SUCCESS",

        message: "Daily village report retrieved successfully",

        data,
      });
    } catch (err) {
      notify(
        createNotifyEvent({
          type: "error",

          code: "DAILY_VILLAGE_REPORT_FAILED",

          message: err.message,
        }),
      );

      return sendError(res, {
        status: 500,

        code: "DAILY_VILLAGE_REPORT_FAILED",

        message: err.message,
      });
    }
  },
);

/**
 * =========================================================
 * MONTHLY VILLAGE REPORT
 * =========================================================
 *
 * GET
 * /location-report/village/monthly
 *
 * query:
 * - subdistrict_id
 * - year
 * - month
 */
router.get(
  "/location-report/village/monthly",

  programDatabaseMiddleware,

  async (req, res) => {
    const subdistrict_id = Number(req.query.subdistrict_id);

    const year = Number(req.query.year);

    const month = Number(req.query.month);

    try {
      // ===================================
      // VALIDATE
      // ===================================
      if (!subdistrict_id) {
        return sendError(res, {
          status: 400,

          code: "SUBDISTRICT_ID_REQUIRED",

          message: "subdistrict_id is required",
        });
      }

      if (!year) {
        return sendError(res, {
          status: 400,

          code: "YEAR_REQUIRED",

          message: "year is required",
        });
      }

      if (!month) {
        return sendError(res, {
          status: 400,

          code: "MONTH_REQUIRED",

          message: "month is required",
        });
      }

      // ===================================
      // QUERY
      // ===================================
      const data = await getMonthlyVillageReport(
        subdistrict_id,

        year,

        month,
      );

      return sendSuccess(res, {
        code: "MONTHLY_VILLAGE_REPORT_SUCCESS",

        message: "Monthly village report retrieved successfully",

        data,
      });
    } catch (err) {
      notify(
        createNotifyEvent({
          type: "error",

          code: "MONTHLY_VILLAGE_REPORT_FAILED",

          message: err.message,
        }),
      );

      return sendError(res, {
        status: 500,

        code: "MONTHLY_VILLAGE_REPORT_FAILED",

        message: err.message,
      });
    }
  },
);

/**
 * =========================================================
 * DAILY SUBDISTRICT REPORT
 * =========================================================
 *
 * GET
 * /location-report/subdistrict/daily
 *
 * query:
 * - district_id
 * - report_date
 */
router.get(
  "/location-report/subdistrict/daily",

  programDatabaseMiddleware,

  async (req, res) => {
    const district_id = Number(req.query.district_id);

    const report_date = req.query.report_date;

    try {
      // ===================================
      // VALIDATE
      // ===================================
      if (!district_id) {
        return sendError(res, {
          status: 400,

          code: "DISTRICT_ID_REQUIRED",

          message: "district_id is required",
        });
      }

      if (!report_date) {
        return sendError(res, {
          status: 400,

          code: "REPORT_DATE_REQUIRED",

          message: "report_date is required",
        });
      }

      // ===================================
      // QUERY
      // ===================================
      const data = await getDailySubdistrictReport(
        district_id,

        report_date,
      );

      return sendSuccess(res, {
        code: "DAILY_SUBDISTRICT_REPORT_SUCCESS",

        message: "Daily subdistrict report retrieved successfully",

        data,
      });
    } catch (err) {
      notify(
        createNotifyEvent({
          type: "error",

          code: "DAILY_SUBDISTRICT_REPORT_FAILED",

          message: err.message,
        }),
      );

      return sendError(res, {
        status: 500,

        code: "DAILY_SUBDISTRICT_REPORT_FAILED",

        message: err.message,
      });
    }
  },
);

/**
 * =========================================================
 * MONTHLY SUBDISTRICT REPORT
 * =========================================================
 *
 * GET
 * /location-report/subdistrict/monthly
 *
 * query:
 * - district_id
 * - year
 * - month
 */
router.get(
  "/location-report/subdistrict/monthly",

  programDatabaseMiddleware,

  async (req, res) => {
    const district_id = Number(req.query.district_id);

    const year = Number(req.query.year);

    const month = Number(req.query.month);

    try {
      // ===================================
      // VALIDATE
      // ===================================
      if (!district_id) {
        return sendError(res, {
          status: 400,

          code: "DISTRICT_ID_REQUIRED",

          message: "district_id is required",
        });
      }

      if (!year) {
        return sendError(res, {
          status: 400,

          code: "YEAR_REQUIRED",

          message: "year is required",
        });
      }

      if (!month) {
        return sendError(res, {
          status: 400,

          code: "MONTH_REQUIRED",

          message: "month is required",
        });
      }

      // ===================================
      // QUERY
      // ===================================
      const data = await getMonthlySubdistrictReport(
        district_id,

        year,

        month,
      );

      return sendSuccess(res, {
        code: "MONTHLY_SUBDISTRICT_REPORT_SUCCESS",

        message: "Monthly subdistrict report retrieved successfully",

        data,
      });
    } catch (err) {
      notify(
        createNotifyEvent({
          type: "error",

          code: "MONTHLY_SUBDISTRICT_REPORT_FAILED",

          message: err.message,
        }),
      );

      return sendError(res, {
        status: 500,

        code: "MONTHLY_SUBDISTRICT_REPORT_FAILED",

        message: err.message,
      });
    }
  },
);

/**
 * =========================================================
 * DAILY DISTRICT REPORT
 * =========================================================
 *
 * GET
 * /location-report/district/daily
 *
 * query:
 * - province_id
 * - report_date
 */
router.get(
  "/location-report/district/daily",

  programDatabaseMiddleware,

  async (req, res) => {
    const province_id = Number(req.query.province_id);

    const report_date = req.query.report_date;

    try {
      // ===================================
      // VALIDATE
      // ===================================
      if (!province_id) {
        return sendError(res, {
          status: 400,

          code: "PROVINCE_ID_REQUIRED",

          message: "province_id is required",
        });
      }

      if (!report_date) {
        return sendError(res, {
          status: 400,

          code: "REPORT_DATE_REQUIRED",

          message: "report_date is required",
        });
      }

      // ===================================
      // QUERY
      // ===================================
      const data = await getDailyDistrictReport(
        province_id,

        report_date,
      );

      return sendSuccess(res, {
        code: "DAILY_DISTRICT_REPORT_SUCCESS",

        message: "Daily district report retrieved successfully",

        data,
      });
    } catch (err) {
      notify(
        createNotifyEvent({
          type: "error",

          code: "DAILY_DISTRICT_REPORT_FAILED",

          message: err.message,
        }),
      );

      return sendError(res, {
        status: 500,

        code: "DAILY_DISTRICT_REPORT_FAILED",

        message: err.message,
      });
    }
  },
);

/**
 * =========================================================
 * MONTHLY DISTRICT REPORT
 * =========================================================
 *
 * GET
 * /location-report/district/monthly
 *
 * query:
 * - province_id
 * - year
 * - month
 */
router.get(
  "/location-report/district/monthly",

  programDatabaseMiddleware,

  async (req, res) => {
    const province_id = Number(req.query.province_id);

    const year = Number(req.query.year);

    const month = Number(req.query.month);

    try {
      // ===================================
      // VALIDATE
      // ===================================
      if (!province_id) {
        return sendError(res, {
          status: 400,

          code: "PROVINCE_ID_REQUIRED",

          message: "province_id is required",
        });
      }

      if (!year) {
        return sendError(res, {
          status: 400,

          code: "YEAR_REQUIRED",

          message: "year is required",
        });
      }

      if (!month) {
        return sendError(res, {
          status: 400,

          code: "MONTH_REQUIRED",

          message: "month is required",
        });
      }

      // ===================================
      // QUERY
      // ===================================
      const data = await getMonthlyDistrictReport(
        province_id,

        year,

        month,
      );

      return sendSuccess(res, {
        code: "MONTHLY_DISTRICT_REPORT_SUCCESS",

        message: "Monthly district report retrieved successfully",

        data,
      });
    } catch (err) {
      notify(
        createNotifyEvent({
          type: "error",

          code: "MONTHLY_DISTRICT_REPORT_FAILED",

          message: err.message,
        }),
      );

      return sendError(res, {
        status: 500,

        code: "MONTHLY_DISTRICT_REPORT_FAILED",

        message: err.message,
      });
    }
  },
);

export default router;
