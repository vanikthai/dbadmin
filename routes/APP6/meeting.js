// 📄 File: routes/APP6/meeting.js

import { Router } from "express";
import meeting from "../../models/APP6/meeting.js";

import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";

import { sendSuccess, sendError, createNotifyEvent } from "../../core/response.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP6;

const router = Router();

/**
 * 📋 LIST TODAY
 * GET /meeting
 */
router.get("/meeting", programDatabaseMiddleware, async (req, res) => {
  try {
    const databaseName = DEFAULT_DB;

    const data = await meeting.list(databaseName, req.program);

    return sendSuccess(res, {
      code: "MEETING_LIST",
      message: "Meeting list retrieved",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "MEETING_LIST_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔍 FIND BY ID
 * GET /meeting/detail/:id
 */
router.get("/meeting/detail/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  try {
    const databaseName = DEFAULT_DB;

    const data = await meeting.findById(databaseName, id);

    if (!data) {
      return sendError(res, {
        status: 404,
        code: "MEETING_NOT_FOUND",
        message: "Meeting not found",
      });
    }

    return sendSuccess(res, {
      code: "MEETING_FOUND",
      message: "Meeting retrieved successfully",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "MEETING_FETCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * ➕ ADD NEW
 * POST /meeting
 */
router.post("/meeting", programDatabaseMiddleware, async (req, res) => {
  const { unit_id, chairman, officer, sender, meeting_status } = req.body;

  if (!unit_id) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "unit_id required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    const id = await meeting.addNew(
      databaseName,
      {
        unit_id,
        chairman,
        officer,
        sender,
        meeting_status,
      },
      req.program,
    );

    return sendSuccess(res, {
      code: "MEETING_CREATED",
      message: "Meeting created successfully",

      data: {
        meeting_id: id,
      },

      events: [
        createNotifyEvent({
          target: "user",
          type: "success",
          code: "MEETING_CREATED",
          message: `Meeting created id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "MEETING_CREATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ✏️ UPDATE
 * PUT /meeting/:id
 */
router.put("/meeting/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  const { unit_id, chairman, officer, sender, meeting_status } = req.body;

  if (!unit_id) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "unit_id required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    await meeting.update(databaseName, id, {
      unit_id,
      chairman,
      officer,
      sender,
      meeting_status,
    });

    return sendSuccess(res, {
      code: "MEETING_UPDATED",
      message: "Meeting updated successfully",

      events: [
        createNotifyEvent({
          type: "success",
          code: "MEETING_UPDATED",
          message: `Meeting updated id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "MEETING_UPDATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔄 RESET ALL MEETINGS BY PROGRAM
 * DELETE /meeting/reset
 */
router.delete("/meeting/reset", programDatabaseMiddleware, async (req, res) => {
  try {
    const databaseName = DEFAULT_DB;

    const result = await meeting.resetByProgramCode(databaseName, req.program);

    return sendSuccess(res, {
      code: "MEETING_RESET_SUCCESS",
      message: "Meeting data reset successfully",

      data: {
        deleted_count: result.affectedRows,
      },

      events: [
        createNotifyEvent({
          type: "warning",
          code: "MEETING_RESET_SUCCESS",
          message: `Meeting reset program=${req.program?.program_code} deleted=${result.affectedRows}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "MEETING_RESET_FAILED",
      message: err.message,
    });
  }
});

/**
 * ❌ DELETE
 * DELETE /meeting/:id
 */
router.delete("/meeting/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  try {
    const databaseName = DEFAULT_DB;

    await meeting.delete(databaseName, id);

    return sendSuccess(res, {
      code: "MEETING_DELETED",
      message: "Meeting deleted successfully",

      events: [
        createNotifyEvent({
          type: "error",
          code: "MEETING_DELETED",
          message: `Meeting deleted id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "MEETING_DELETE_FAILED",
      message: err.message,
    });
  }
});

export default router;
