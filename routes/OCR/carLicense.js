/**
 * ==========================================================
 * 📄 File: routes/OCR/carLicense.js
 * ==========================================================
 *
 * Program : OCR
 * Database: MySQL (Dynamic per databaseName or req.db)
 *
 * ==========================================================
 */

import { Router } from "express";
import carLicense from "../../models/OCR/carLicense.js";

import { notify } from "../../core/notifier.js";
import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";
import { sendSuccess, sendError, createNotifyEvent } from "../../core/response.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP7;

const router = Router();

/**
 * ------------------------------------------------
 * GET /car-license/:car_id
 * Find Car License by car_id
 * ------------------------------------------------
 */
router.get("/car-license/:car_id", programDatabaseMiddleware, async (req, res) => {
    const { car_id } = req.params;

    try {
        const databaseName = DEFAULT_DB;

        const data = await carLicense.findById(databaseName, car_id);

        if (!data) {
            return sendError(res, {
                status: 404,
                code: "CAR_LICENSE_NOT_FOUND",
                message: "Car license not found",
            });
        }

        return sendSuccess(res, {
            code: "CAR_LICENSE_FOUND",
            message: "Car license retrieved successfully",
            data,
        });
    } catch (err) {
        return sendError(res, {
            status: 500,
            code: "CAR_LICENSE_FETCH_FAILED",
            message: err.message,
        });
    }
});

/**
 * ------------------------------------------------
 * GET /car-license
 * Get All Car Licenses
 * ------------------------------------------------
 */
router.get("/car-license", programDatabaseMiddleware, async (req, res) => {
    try {
        const databaseName = DEFAULT_DB;

        const list = await carLicense.getAll(databaseName, req.program);

        return sendSuccess(res, {
            code: "CAR_LICENSE_LIST",
            message: "Car licenses retrieved successfully",
            data: list,
        });
    } catch (err) {
        return sendError(res, {
            status: 500,
            code: "CAR_LICENSE_FETCH_FAILED",
            message: err.message,
        });
    }
});

/**
 * ------------------------------------------------
 * GET /car-license/plate/:plate_no/:province
 * Find Car License by Plate
 * ------------------------------------------------
 */
router.get("/car-license/plate/:plate_no/:province", programDatabaseMiddleware, async (req, res) => {
    const { plate_no, province } = req.params;

    try {
        const databaseName = DEFAULT_DB;

        const data = await carLicense.findByPlate(databaseName, plate_no, province, req.program);

        if (!data) {
            return sendError(res, {
                status: 404,
                code: "CAR_LICENSE_NOT_FOUND",
                message: "Car license not found",
            });
        }

        return sendSuccess(res, {
            code: "CAR_LICENSE_FOUND",
            message: "Car license retrieved successfully",
            data,
        });
    } catch (err) {
        return sendError(res, {
            status: 500,
            code: "CAR_LICENSE_FETCH_FAILED",
            message: err.message,
        });
    }
});

/**
 * ------------------------------------------------
 * POST /car-license
 * Create Car License
 * ------------------------------------------------
 */
router.post("/car-license", programDatabaseMiddleware, async (req, res) => {
    const { room_id, user_id, plate_no, province, register_date, expire_date, metadata } = req.body;

    if (!plate_no || !province || !user_id) {
        return sendError(res, {
            status: 400,
            code: "INVALID_INPUT",
            message: "plate_no, province and user_id are required",
        });
    }

    try {
        const databaseName = DEFAULT_DB;

        const car_id = await carLicense.addCarLicense(
            databaseName,
            {
                room_id,
                user_id,
                plate_no,
                province,
                register_date,
                expire_date,
                metadata,
            },
            req.program,
        );

        notify({
            type: "success",
            code: "CAR_LICENSE_CREATED",
            message: `Car license created : ${plate_no}`,
            target: "all",
        });

        return sendSuccess(res, {
            code: "CAR_LICENSE_CREATED",
            message: "Car license created successfully",
            data: {
                car_id,
            },
            events: [
                createNotifyEvent({
                    target: "user",
                    type: "success",
                    code: "CAR_LICENSE_CREATED",
                    message: `ทะเบียน ${plate_no} ถูกสร้างเรียบร้อย`,
                }),
            ],
        });
    } catch (err) {
        return sendError(res, {
            status: 500,
            code: "CAR_LICENSE_CREATE_FAILED",
            message: err.message,
        });
    }
});

/**
 * ------------------------------------------------
 * POST /car-license/update
 * Update Car License
 * ------------------------------------------------
 */
router.post("/car-license/update", programDatabaseMiddleware, async (req, res) => {
    const { car_id, plate_no, province, register_date, expire_date, metadata } = req.body;

    if (!car_id) {
        return sendError(res, {
            status: 400,
            code: "INVALID_INPUT",
            message: "car_id required",
        });
    }

    try {
        const databaseName = DEFAULT_DB;

        await carLicense.updateCarLicense(databaseName, car_id, {
            plate_no,
            province,
            register_date,
            expire_date,
            metadata,
        });

        notify({
            type: "warning",
            code: "CAR_LICENSE_UPDATED",
            message: `Car license updated : ${car_id}`,
            target: "all",
        });

        return sendSuccess(res, {
            code: "CAR_LICENSE_UPDATED",
            message: "Car license updated successfully",
            events: [
                createNotifyEvent({
                    target: "user",
                    type: "warning",
                    code: "CAR_LICENSE_UPDATED",
                    message: `ทะเบียน ${plate_no} ถูกแก้ไขแล้ว`,
                }),
            ],
        });
    } catch (err) {
        return sendError(res, {
            status: 500,
            code: "CAR_LICENSE_UPDATE_FAILED",
            message: err.message,
        });
    }
});

/**
 * ------------------------------------------------
 * DELETE /car-license/:car_id
 * Delete Car License
 * ------------------------------------------------
 */
router.delete("/car-license/:car_id", programDatabaseMiddleware, async (req, res) => {
    const { car_id } = req.params;

    try {
        const databaseName = DEFAULT_DB;

        await carLicense.deleteCarLicense(databaseName, car_id);

        notify({
            type: "error",
            code: "CAR_LICENSE_DELETED",
            message: `Car license deleted : ${car_id}`,
            target: "all",
        });

        return sendSuccess(res, {
            code: "CAR_LICENSE_DELETED",
            message: "Car license deleted successfully",
            events: [
                createNotifyEvent({
                    target: "user",
                    type: "error",
                    code: "CAR_LICENSE_DELETED",
                    message: `ทะเบียนรถถูกลบแล้ว`,
                }),
            ],
        });
    } catch (err) {
        return sendError(res, {
            status: 500,
            code: "CAR_LICENSE_DELETE_FAILED",
            message: err.message,
        });
    }
});

export default router;
