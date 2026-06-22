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
 * 🔄 UPDATE STATUS
 * PATCH /schedule/:id/status
 */
router.patch("/schedule/:id/status", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);
  const data = req.body; // ✅ ใช้แบบเดียวกับ page9

  if (!id) {
    return sendError(res, {
      status: 400,
      code: "INVALID_ID",
      message: "Invalid schedule id",
    });
  }

  if (!data?.status) {
    return sendError(res, {
      status: 400,
      code: "INVALID_STATUS",
      message: "Status is required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    // ✅ ส่งทั้ง object เหมือน page9
    const updated = await dailySchedule.updateStatus(databaseName, id, data);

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
      data: { id, ...data }, // ✅ เหมือน page9
      events: [
        createNotifyEvent({
          target: "user",
          type: "info",
          code: "SCHEDULE_STATUS_UPDATED",
          message: `Schedule status updated id=${id} -> ${data.status}`,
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
 * 🔄 UPDATE PAGE1
 */
router.patch("/schedule/:id/page1", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);
  const data = req.body;

  if (!id) {
    return sendError(res, {
      status: 400,
      code: "INVALID_ID",
      message: "Invalid schedule id",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    const updated = await dailySchedule.page1(databaseName, id, data);

    if (!updated) {
      return sendError(res, {
        status: 404,
        code: "SCHEDULE_NOT_FOUND",
        message: "Schedule not found",
      });
    }

    return sendSuccess(res, {
      code: "SCHEDULE_PAGE1_UPDATED",
      message: "Schedule page1 updated successfully",
      data: { id, ...data },
      events: [
        createNotifyEvent({
          target: "user",
          type: "info",
          code: "SCHEDULE_PAGE1_UPDATED",
          message: `Schedule page1 updated id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "SCHEDULE_PAGE1_UPDATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔄 UPDATE PAGE2
 */
router.patch("/schedule/:id/page2", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);
  const data = req.body;

  try {
    const databaseName = DEFAULT_DB;
    const updated = await dailySchedule.page2(databaseName, id, data);

    if (!updated) {
      return sendError(res, {
        status: 404,
        code: "SCHEDULE_NOT_FOUND",
        message: "Schedule not found",
      });
    }

    return sendSuccess(res, {
      code: "SCHEDULE_PAGE2_UPDATED",
      message: "Schedule page2 updated successfully",
      data: { id, ...data },
      events: [
        createNotifyEvent({
          target: "user",
          type: "info",
          code: "SCHEDULE_PAGE2_UPDATED",
          message: `Schedule page2 updated id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "SCHEDULE_PAGE2_UPDATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔄 UPDATE PAGE3
 */
router.patch("/schedule/:id/page3", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);
  const data = req.body;

  try {
    const databaseName = DEFAULT_DB;
    const updated = await dailySchedule.page3(databaseName, id, data);

    if (!updated) {
      return sendError(res, {
        status: 404,
        code: "SCHEDULE_NOT_FOUND",
        message: "Schedule not found",
      });
    }

    return sendSuccess(res, {
      code: "SCHEDULE_PAGE3_UPDATED",
      message: "Schedule page3 updated successfully",
      data: { id, ...data },
      events: [
        createNotifyEvent({
          target: "user",
          type: "info",
          code: "SCHEDULE_PAGE3_UPDATED",
          message: `Schedule page3 updated id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "SCHEDULE_PAGE3_UPDATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔄 UPDATE PAGE4
 */
router.patch("/schedule/:id/page4", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);
  const data = req.body;

  try {
    const databaseName = DEFAULT_DB;
    const updated = await dailySchedule.page4(databaseName, id, data);

    if (!updated) {
      return sendError(res, {
        status: 404,
        code: "SCHEDULE_NOT_FOUND",
        message: "Schedule not found",
      });
    }

    return sendSuccess(res, {
      code: "SCHEDULE_PAGE4_UPDATED",
      message: "Schedule page4 updated successfully",
      data: { id, ...data },
      events: [
        createNotifyEvent({
          target: "user",
          type: "info",
          code: "SCHEDULE_PAGE4_UPDATED",
          message: `Schedule page4 updated id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "SCHEDULE_PAGE4_UPDATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔄 UPDATE PAGE5
 */
router.patch("/schedule/:id/page5", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);
  const data = req.body;

  try {
    const databaseName = DEFAULT_DB;
    const updated = await dailySchedule.page5(databaseName, id, data);

    if (!updated) {
      return sendError(res, {
        status: 404,
        code: "SCHEDULE_NOT_FOUND",
        message: "Schedule not found",
      });
    }

    return sendSuccess(res, {
      code: "SCHEDULE_PAGE5_UPDATED",
      message: "Schedule page5 updated successfully",
      data: { id, ...data },
      events: [
        createNotifyEvent({
          target: "user",
          type: "info",
          code: "SCHEDULE_PAGE5_UPDATED",
          message: `Schedule page5 updated id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "SCHEDULE_PAGE5_UPDATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔄 UPDATE PAGE6
 */
router.patch("/schedule/:id/page6", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);
  const data = req.body;

  try {
    const databaseName = DEFAULT_DB;
    const updated = await dailySchedule.page6(databaseName, id, data);

    if (!updated) {
      return sendError(res, {
        status: 404,
        code: "SCHEDULE_NOT_FOUND",
        message: "Schedule not found",
      });
    }

    return sendSuccess(res, {
      code: "SCHEDULE_PAGE6_UPDATED",
      message: "Schedule page6 updated successfully",
      data: { id, ...data },
      events: [
        createNotifyEvent({
          target: "user",
          type: "info",
          code: "SCHEDULE_PAGE6_UPDATED",
          message: `Schedule page6 updated id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "SCHEDULE_PAGE6_UPDATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔄 UPDATE PAGE7
 */
router.patch("/schedule/:id/page7", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);
  const data = req.body;

  try {
    const databaseName = DEFAULT_DB;
    const updated = await dailySchedule.page7(databaseName, id, data);

    if (!updated) {
      return sendError(res, {
        status: 404,
        code: "SCHEDULE_NOT_FOUND",
        message: "Schedule not found",
      });
    }

    return sendSuccess(res, {
      code: "SCHEDULE_PAGE7_UPDATED",
      message: "Schedule page7 updated successfully",
      data: { id, ...data },
      events: [
        createNotifyEvent({
          target: "user",
          type: "info",
          code: "SCHEDULE_PAGE7_UPDATED",
          message: `Schedule page7 updated id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "SCHEDULE_PAGE7_UPDATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔄 UPDATE PAGE8
 */
router.patch("/schedule/:id/page8", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);
  const data = req.body;

  try {
    if (!req.program?.program_code) {
      return sendError(res, {
        status: 400,
        code: "PROGRAM_NOT_FOUND",
        message: "Program context missing",
      });
    }

    const databaseName = DEFAULT_DB;

    // inject program_code
    data.program_code = req.program.program_code;

    const updated = await dailySchedule.page8(databaseName, id, data);

    if (!updated) {
      return sendError(res, {
        status: 404,
        code: "SCHEDULE_NOT_FOUND",
        message: "Schedule not found",
      });
    }

    return sendSuccess(res, {
      code: "SCHEDULE_PAGE8_UPDATED",
      message: "Schedule page8 updated successfully",
      data: { id, ...data },
      events: [
        createNotifyEvent({
          target: "user",
          type: "info",
          code: "SCHEDULE_PAGE8_UPDATED",
          message: `Schedule page8 updated id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "SCHEDULE_PAGE8_UPDATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔄 UPDATE PAGE9
 */
router.patch("/schedule/:id/page9", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);
  const data = req.body;

  try {
    const databaseName = DEFAULT_DB;
    const updated = await dailySchedule.page9(databaseName, id, data);

    if (!updated) {
      return sendError(res, {
        status: 404,
        code: "SCHEDULE_NOT_FOUND",
        message: "Schedule not found",
      });
    }

    return sendSuccess(res, {
      code: "SCHEDULE_PAGE9_UPDATED",
      message: "Schedule page9 updated successfully",
      data: { id, ...data },
      events: [
        createNotifyEvent({
          target: "user",
          type: "info",
          code: "SCHEDULE_PAGE9_UPDATED",
          message: `Schedule page9 updated id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "SCHEDULE_PAGE9_UPDATE_FAILED",
      message: err.message,
    });
  }
});

export default router;
