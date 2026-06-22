import { Router } from "express";
import dailySchedule from "../../models/APP4/dailySchedule.js";
import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";
import { sendSuccess, sendError, createNotifyEvent } from "../../core/response.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP4;

const router = Router();

/**
 * 📋 LIST
 * GET /schedule
 */
router.get("/schedule", programDatabaseMiddleware, async (req, res) => {
  try {
    const databaseName = DEFAULT_DB;

    const list = await dailySchedule.list(databaseName, req.program);

    return sendSuccess(res, {
      code: "SCHEDULE_LIST",
      message: "Schedule retrieved successfully",
      data: list,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "SCHEDULE_FETCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔍 FIND BY ID
 * GET /schedule/:id
 */
router.get("/schedule/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  if (!id) {
    return sendError(res, {
      status: 400,
      code: "INVALID_ID",
      message: "Invalid schedule id",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    const data = await dailySchedule.findById(databaseName, id);

    if (!data) {
      return sendError(res, {
        status: 404,
        code: "SCHEDULE_NOT_FOUND",
        message: "Schedule not found",
      });
    }

    return sendSuccess(res, {
      code: "SCHEDULE_FOUND",
      message: "Schedule retrieved successfully",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "SCHEDULE_FETCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔍 FIND BY NAME
 * GET /schedule/search/:name
 */
router.get("/schedule/search/:name", programDatabaseMiddleware, async (req, res) => {
  const name = req.params.name;

  try {
    const databaseName = DEFAULT_DB;

    const data = await dailySchedule.findByName(databaseName, name, req.program);

    return sendSuccess(res, {
      code: "SCHEDULE_SEARCH_RESULT",
      message: "Search completed",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "SCHEDULE_SEARCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * ➕ ADD NEW
 * POST /schedule
 */
router.post("/schedule", programDatabaseMiddleware, async (req, res) => {
  const data = req.body;

  if (!data || typeof data !== "object") {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "Invalid schedule data",
    });
  }

  /* ===============================
       DEFAULT VALUES (กัน 400)
    =============================== */

  /* ===============================
     DEFAULT VALUES
     =============================== */

  if (data.id_unit === undefined || data.id_unit === null) {
    data.id_unit = 1;
  }

  data.schedule_date = data.schedule_date || new Date().toISOString().slice(0, 10);

  data.schedule_time = data.schedule_time || "00:00";

  data.move_time = data.move_time || "00:00";

  data.activity = data.activity || "-";

  /* ===============================
       FIX OBJECT -> JSON (กัน [object Object])
    =============================== */

  data.chairpersons =
    typeof data.chairpersons === "string" ? data.chairpersons : JSON.stringify(data.chairpersons || []);

  data.participants =
    typeof data.participants === "string" ? data.participants : JSON.stringify(data.participants || []);

  data.responsible_departments =
    typeof data.responsible_departments === "string"
      ? data.responsible_departments
      : JSON.stringify(data.responsible_departments || []);

  data.related_departments =
    typeof data.related_departments === "string"
      ? data.related_departments
      : JSON.stringify(data.related_departments || []);

  try {
    const databaseName = DEFAULT_DB;

    const id = await dailySchedule.addNew(databaseName, data, req.program);

    return sendSuccess(res, {
      code: "SCHEDULE_CREATED",
      message: "Schedule created successfully",
      data: { id },
      events: [
        createNotifyEvent({
          target: "user",
          type: "success",
          code: "SCHEDULE_CREATED",
          message: `Schedule created id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "SCHEDULE_CREATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ✏️ UPDATE
 * PUT /schedule/:id
 */
router.put("/schedule/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);
  const data = req.body;

  if (!id) {
    return sendError(res, {
      status: 400,
      code: "INVALID_ID",
      message: "Invalid schedule id",
    });
  }

  if (!data || typeof data !== "object") {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "Invalid schedule data",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    const updated = await dailySchedule.update(databaseName, id, data);

    if (!updated) {
      return sendError(res, {
        status: 404,
        code: "SCHEDULE_NOT_FOUND",
        message: "Schedule not found",
      });
    }

    return sendSuccess(res, {
      code: "SCHEDULE_UPDATED",
      message: "Schedule updated successfully",
      events: [
        createNotifyEvent({
          target: "user",
          type: "success",
          code: "SCHEDULE_UPDATED",
          message: `Schedule updated id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "SCHEDULE_UPDATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ❌ DELETE
 * DELETE /schedule/:id
 */
router.delete("/schedule/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  if (!id) {
    return sendError(res, {
      status: 400,
      code: "INVALID_ID",
      message: "Invalid schedule id",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    const deleted = await dailySchedule.delete(databaseName, id);

    if (!deleted) {
      return sendError(res, {
        status: 404,
        code: "SCHEDULE_NOT_FOUND",
        message: "Schedule not found",
      });
    }

    return sendSuccess(res, {
      code: "SCHEDULE_DELETED",
      message: "Schedule deleted successfully",
      events: [
        createNotifyEvent({
          target: "user",
          type: "error",
          code: "SCHEDULE_DELETED",
          message: `Schedule deleted id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "SCHEDULE_DELETE_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔄 UPDATE STATUS
 * PATCH /schedule/:id/status
 */
router.patch("/schedule/:id/status", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  if (Number.isNaN(id)) {
    return sendError(res, {
      status: 400,
      code: "INVALID_ID",
      message: "Invalid schedule id",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    // ✅ รองรับทั้ง payload และแบบเดิม
    const body = req.body?.payload || req.body;

    const { status, sender, updated_at } = body;

    if (!status) {
      return sendError(res, {
        status: 400,
        code: "INVALID_STATUS",
        message: "Status is required",
      });
    }

    // (แนะนำ) validate status
    const allowedStatus = ["pending", "เลื่อน", "ยกเลิก", "daily"];
    if (!allowedStatus.includes(status)) {
      return sendError(res, {
        status: 400,
        code: "INVALID_STATUS",
        message: "Invalid status value",
      });
    }

    if (!updated_at) {
      return sendError(res, {
        status: 400,
        code: "MISSING_UPDATED_AT",
        message: "updated_at is required",
      });
    }

    const payload = {
      status,
      ...(sender && { sender }),
      updated_at,
    };

    const updated = await dailySchedule.updateStatus(
      databaseName,
      id,
      payload, // ✅ ส่ง payload ทั้งก้อน
    );

    if (!updated) {
      return sendError(res, {
        status: 404,
        code: "SCHEDULE_NOT_FOUND",
        message: "Schedule not found",
      });
    }

    return sendSuccess(res, {
      code: "SCHEDULE_STATUS_UPDATED",
      message: "Schedule status updated successfully",
      data: {
        id,
        ...payload,
      },
      events: [
        createNotifyEvent({
          target: "user",
          type: "info",
          code: "SCHEDULE_STATUS_UPDATED",
          message: `Schedule status updated id=${id} -> ${status}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "SCHEDULE_STATUS_UPDATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * 📄 COPY SCHEDULE
 * POST /schedule/:id/copy
 */
router.post("/schedule/:id/copy", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  if (!id) {
    return sendError(res, {
      status: 400,
      code: "INVALID_ID",
      message: "Invalid schedule id",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    /* =========================
       COPY RECORD
    ========================= */

    const { new_daily_id } = await dailySchedule.copy(databaseName, id);

    return sendSuccess(res, {
      code: "SCHEDULE_COPIED",
      message: "Schedule copied successfully",
      data: {
        source_id: id,
        new_daily_id,
      },
      events: [
        createNotifyEvent({
          target: "user",
          type: "success",
          code: "SCHEDULE_COPIED",
          message: `Schedule copied id=${id} -> ${new_daily_id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "SCHEDULE_COPY_FAILED",
      message: err.message,
    });
  }
});

export default router;
