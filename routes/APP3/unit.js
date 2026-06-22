import { Router } from "express";
import unit from "../../models/APP3/unit.js";
import { notify } from "../../core/notifier.js";
import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";
import { sendSuccess, sendError, createNotifyEvent } from "../../core/response.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP3;

const router = Router();

/**
 * routes/APP3/unit.js
 * Program: APP3
 * Database: MySQL (Dynamic per databaseName or req.db)
 */

/**
 * ------------------------------------------------
 * GET /unit/:id
 * หา unit ด้วย id
 * ------------------------------------------------
 */
router.get("/unit/:id", programDatabaseMiddleware, async (req, res) => {
  const { id } = req.params;

  try {
    const databaseName = DEFAULT_DB;

    const data = await unit.findById(databaseName, id);

    if (!data) {
      return sendError(res, {
        status: 404,
        code: "UNIT_NOT_FOUND",
        message: "Unit not found",
      });
    }

    return sendSuccess(res, {
      code: "UNIT_FOUND",
      message: "Unit retrieved successfully",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "UNIT_FETCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * ------------------------------------------------
 * GET /unit
 * ดึง unit ทั้งหมด
 * ------------------------------------------------
 */
router.get("/unit", programDatabaseMiddleware, async (req, res) => {
  try {
    const databaseName = DEFAULT_DB;

    const list = await unit.getAll(
      databaseName,
      req.program, // 🔥 สำคัญ
    );

    return sendSuccess(res, {
      code: "UNIT_LIST",
      message: "Units retrieved successfully",
      data: list,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "UNIT_FETCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * ------------------------------------------------
 * GET /unit/name/:name
 * หา unit ด้วยชื่อ
 * ------------------------------------------------
 */
router.get("/unit/name/:name", programDatabaseMiddleware, async (req, res) => {
  const { name } = req.params;

  try {
    const databaseName = DEFAULT_DB;

    const data = await unit.findByName(
      databaseName,
      name,
      req.program, // 🔥 สำคัญ
    );

    if (!data) {
      return sendError(res, {
        status: 404,
        code: "UNIT_NOT_FOUND",
        message: "Unit not found",
      });
    }

    return sendSuccess(res, {
      code: "UNIT_FOUND",
      message: "Unit retrieved successfully",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "UNIT_FETCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * ------------------------------------------------
 * POST /unit
 * เพิ่ม unit
 * ------------------------------------------------
 */
router.post("/unit", programDatabaseMiddleware, async (req, res) => {
  const { unit: unitName } = req.body;

  if (!unitName) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "Unit name required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    const id_unit = await unit.addUnit(
      databaseName,
      unitName,
      req.program, // 🔥 สำคัญ
    );

    notify({
      type: "success",
      code: "UNIT_CREATED",
      message: `Unit created: ${unitName}`,
      target: "all",
    });

    return sendSuccess(res, {
      code: "UNIT_CREATED",
      message: "Unit created successfully",
      data: { id_unit, unit: unitName },
      events: [
        createNotifyEvent({
          target: "user",
          type: "success",
          code: "UNIT_CREATED",
          message: `Unit created: ${unitName}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "UNIT_CREATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ------------------------------------------------
 * POST /unit/update
 * update unit name
 * ------------------------------------------------
 */
router.post("/unit/update", programDatabaseMiddleware, async (req, res) => {
  const { id_unit, unit: unitName } = req.body;

  if (!id_unit || !unitName) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "id_unit and unit required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    await unit.updateUnit(databaseName, id_unit, unitName);

    notify({
      type: "warning",
      code: "UNIT_UPDATED",
      message: `Unit updated: id=${id_unit} → ${unitName}`,
      target: "all",
    });

    return sendSuccess(res, {
      code: "UNIT_UPDATED",
      message: "Unit updated successfully",
      events: [
        createNotifyEvent({
          target: "user",
          type: "warning",
          code: "UNIT_UPDATED",
          message: `Unit updated: id=${id_unit} → ${unitName}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "UNIT_UPDATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ------------------------------------------------
 * POST /unit/update-meeting
 * update in_meeting
 * ------------------------------------------------
 */
router.post("/unit/update-meeting", programDatabaseMiddleware, async (req, res) => {
  const { id_unit, in_meeting } = req.body;

  if (!id_unit) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "id_unit required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    await unit.updateMeetingStatus(databaseName, id_unit, in_meeting);

    notify({
      type: "warning",
      code: "UNIT_MEETING_UPDATED",
      message: `Unit meeting status updated: ${id_unit} → ${in_meeting}`,
      target: "all",
    });

    return sendSuccess(res, {
      code: "UNIT_MEETING_UPDATED",
      message: "Meeting status updated",
      events: [
        createNotifyEvent({
          target: "user",
          type: "warning",
          code: "UNIT_MEETING_UPDATED",
          message: `Unit meeting status updated: ${id_unit} → ${in_meeting}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "UNIT_MEETING_UPDATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ------------------------------------------------
 * DELETE /unit/:id
 * ลบ unit
 * ------------------------------------------------
 */
router.delete("/unit/:id", programDatabaseMiddleware, async (req, res) => {
  const { id } = req.params;

  try {
    const databaseName = DEFAULT_DB;

    await unit.deleteUnit(databaseName, id);

    notify({
      type: "error",
      code: "UNIT_DELETED",
      message: `Unit deleted: ${id}`,
      target: "all",
    });

    return sendSuccess(res, {
      code: "UNIT_DELETED",
      message: "Unit deleted successfully",
      events: [
        createNotifyEvent({
          target: "user",
          type: "error",
          code: "UNIT_DELETED",
          message: `Unit deleted: ${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "UNIT_DELETE_FAILED",
      message: err.message,
    });
  }
});

export default router;
