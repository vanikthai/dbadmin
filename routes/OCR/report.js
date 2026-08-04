/**
 * ==========================================================
 * 📄 File: routes/OCR/report.js
 * ==========================================================
 *
 * Program : OCR Report
 * Database: MySQL (Dynamic per databaseName or req.db)
 *
 * ==========================================================
 */

import { Router } from "express";

import report from "../../models/OCR/report.js";

import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";

import { sendSuccess, sendError } from "../../core/response.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP7;

const router = Router();

/**
 * ------------------------------------------------
 * GET /report/summary
 *
 * Query
 * room_id
 * year
 * month
 * ------------------------------------------------
 */
router.get("/report/summary", programDatabaseMiddleware, async (req, res) => {
    try {
        const databaseName = DEFAULT_DB;

        const result = await report.getSummary(databaseName, req.program, {
            room_id: Number(req.query.room_id),
            year: req.query.year ? Number(req.query.year) : null,
            month: req.query.month ? Number(req.query.month) : null,
        });

        return sendSuccess(res, {
            code: "REPORT_SUMMARY",
            message: "Report summary retrieved successfully",
            data: result,
        });
    } catch (err) {
        return sendError(res, {
            status: 500,
            code: "REPORT_SUMMARY_FAILED",
            message: err.message,
        });
    }
});

/**
 * ------------------------------------------------
 * GET /report/monthly
 *
 * Query
 * room_id
 * year
 * month
 * ------------------------------------------------
 */
router.get("/report/monthly", programDatabaseMiddleware, async (req, res) => {
    try {
        const databaseName = DEFAULT_DB;

        const result = await report.getMonthly(databaseName, req.program, {
            room_id: Number(req.query.room_id),
            year: Number(req.query.year),
            month: Number(req.query.month),
        });

        return sendSuccess(res, {
            code: "REPORT_MONTHLY",
            message: "Monthly report retrieved successfully",
            data: result,
        });
    } catch (err) {
        return sendError(res, {
            status: 500,
            code: "REPORT_MONTHLY_FAILED",
            message: err.message,
        });
    }
});

/**
 * ------------------------------------------------
 * GET /report/yearly
 *
 * Query
 * room_id
 * year
 * ------------------------------------------------
 */
router.get("/report/yearly", programDatabaseMiddleware, async (req, res) => {
    try {
        const databaseName = DEFAULT_DB;

        const result = await report.getYearly(databaseName, req.program, {
            room_id: Number(req.query.room_id),
            year: Number(req.query.year),
        });

        return sendSuccess(res, {
            code: "REPORT_YEARLY",
            message: "Yearly report retrieved successfully",
            data: result,
        });
    } catch (err) {
        return sendError(res, {
            status: 500,
            code: "REPORT_YEARLY_FAILED",
            message: err.message,
        });
    }
});

export default router;
