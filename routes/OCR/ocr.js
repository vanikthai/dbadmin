/**
 * ==========================================================
 * 📄 File: routes/OCR/ocr.js
 * ==========================================================
 *
 * Program : OCR
 * Database: MySQL (Dynamic per databaseName or req.db)
 *
 * ==========================================================
 */

import { Router } from "express";
import ocr from "../../models/OCR/ocr.js";

import { notify } from "../../core/notifier.js";
import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";
import { sendSuccess, sendError, createNotifyEvent } from "../../core/response.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP7;

const router = Router();

/**
 * ------------------------------------------------
 * GET /ocr/:id
 * Find OCR by id
 * ------------------------------------------------
 */
router.get("/ocr/:id", programDatabaseMiddleware, async (req, res) => {
    const { id } = req.params;

    try {
        const databaseName = DEFAULT_DB;

        const row = await ocr.findById(databaseName, id);

        if (!row) {
            return sendError(res, {
                status: 404,
                code: "OCR_NOT_FOUND",
                message: "OCR record not found",
            });
        }

        return sendSuccess(res, {
            code: "OCR_FOUND",
            message: "OCR retrieved successfully",
            data: row,
        });
    } catch (err) {
        return sendError(res, {
            status: 500,
            code: "OCR_FETCH_FAILED",
            message: err.message,
        });
    }
});

/**
 * ------------------------------------------------
 * POST /ocr
 * Create OCR
 * ------------------------------------------------
 */
router.post("/ocr", programDatabaseMiddleware, async (req, res) => {
    try {
        const databaseName = DEFAULT_DB;

        const record = await ocr.addOCR(
            databaseName,
            req.body,
            req.program, // ✅ program_code มาจาก middleware
        );

        notify({
            type: "success",
            code: "OCR_CREATED",
            message: `OCR created id=${record.id}`,
            target: "all",
        });

        return sendSuccess(res, {
            code: "OCR_CREATED",
            message: "OCR created successfully",
            data: record,
            events: [
                createNotifyEvent({
                    target: "user",
                    type: "success",
                    code: "OCR_CREATED",
                    message: `OCR created id=${record.id}`,
                }),
            ],
        });
    } catch (err) {
        return sendError(res, {
            status: 500,
            code: "OCR_CREATE_FAILED",
            message: err.message,
        });
    }
});
/**
 * ------------------------------------------------
 * GET /ocr?page=1&limit=20&room_id=1
 * OCR List (Pagination)
 * ------------------------------------------------
 */
router.get("/ocr", programDatabaseMiddleware, async (req, res) => {
    try {
        const databaseName = DEFAULT_DB;

        const room_id = Number(req.query.room_id);

        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;

        const result = await ocr.getOCRList(databaseName, req.program, room_id, page, limit);

        return sendSuccess(res, {
            code: "OCR_LIST",
            message: "OCR retrieved successfully",
            data: result,
        });
    } catch (err) {
        return sendError(res, {
            status: 500,
            code: "OCR_LIST_FAILED",
            message: err.message,
        });
    }
});

/**
 * ------------------------------------------------
 * DELETE /ocr/:id
 * Delete OCR
 * ------------------------------------------------
 */
router.delete("/ocr/:id", programDatabaseMiddleware, async (req, res) => {
    const { id } = req.params;

    try {
        const databaseName = DEFAULT_DB;

        await ocr.deleteOCR(databaseName, id);

        notify({
            type: "warning",
            code: "OCR_DELETED",
            message: `OCR deleted id=${id}`,
            target: "all",
        });

        return sendSuccess(res, {
            code: "OCR_DELETED",
            message: "OCR deleted successfully",
            events: [
                createNotifyEvent({
                    target: "user",
                    type: "warning",
                    code: "OCR_DELETED",
                    message: `OCR deleted id=${id}`,
                }),
            ],
        });
    } catch (err) {
        return sendError(res, {
            status: 500,
            code: "OCR_DELETE_FAILED",
            message: err.message,
        });
    }
});

export default router;
