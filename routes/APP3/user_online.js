/**
 * 📄 File: routes/APP3/user_online.js
 * Program: APP3
 * -----------------------------------
 * Manage realtime user online state
 */

import { Router } from "express";
import userOnline from "../../models/APP3/user_online.js";
import { notify } from "../../core/notifier.js";
import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";
import { sendSuccess, sendError, createNotifyEvent } from "../../core/response.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP3;

const router = Router();

/**
 * ------------------------------------------------
 * GET /user-online
 * ดึง user ที่ online ทั้งหมด
 * ------------------------------------------------
 */
router.get("/user-online", programDatabaseMiddleware, async (req, res) => {
  try {
    const databaseName = DEFAULT_DB;

    const rows = await userOnline.getOnlineUsers(databaseName);

    return sendSuccess(res, {
      code: "USER_ONLINE_LIST",
      message: "Online users retrieved successfully",
      data: rows,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "USER_ONLINE_FETCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * ------------------------------------------------
 * GET /user-online/:user_id
 * ตรวจสอบว่า online หรือไม่
 * ------------------------------------------------
 */
router.get("/user-online/:user_id", programDatabaseMiddleware, async (req, res) => {
  const { user_id } = req.params;

  try {
    const databaseName = DEFAULT_DB;

    const isOnline = await userOnline.isOnline(databaseName, user_id);

    return sendSuccess(res, {
      code: "USER_ONLINE_STATUS",
      message: "User online status retrieved",
      data: {
        user_id,
        is_online: isOnline,
      },
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "USER_ONLINE_CHECK_FAILED",
      message: err.message,
    });
  }
});

/**
 * ------------------------------------------------
 * POST /user-online/connect
 * set user online (manual / fallback)
 * ------------------------------------------------
 */
router.post("/user-online/connect", programDatabaseMiddleware, async (req, res) => {
  const user = req.body;

  if (!user?.user_id) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "user_id is required",
    });
  }

  try {
    // ✅ validate program context
    if (!req.program) {
      return sendError(res, {
        status: 400,
        code: "PROGRAM_CONTEXT_MISSING",
        message: "Program context is required",
      });
    }

    // ✅ ใช้ db_name ที่ถูกต้อง
    const databaseName = req.program.db_name ?? "mobile";

    // ✅ optional: validate fields เพิ่ม (กัน data ไม่ครบ)
    const payload = {
      user_id: user.user_id,
      username: user.username || null,
      profile_picture: user.profile_picture || null,
      id_unit: user.id_unit ?? null,
      program_code: user.program_code || null,
    };

    await userOnline.setOnline(databaseName, payload);

    notify({
      type: "info",
      code: "USER_ONLINE",
      message: `User online: ${payload.username || payload.user_id}`,
      target: "all",
    });

    return sendSuccess(res, {
      code: "USER_ONLINE",
      message: "User set to online",
      events: [
        createNotifyEvent({
          type: "info",
          code: "USER_ONLINE",
          message: `User online: ${payload.username || payload.user_id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "USER_ONLINE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ------------------------------------------------
 * POST /user-online/disconnect
 * set user offline
 * ------------------------------------------------
 */
router.post("/user-online/disconnect", programDatabaseMiddleware, async (req, res) => {
  const { user_id } = req.body;

  if (!user_id) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "user_id is required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    await userOnline.setOffline(databaseName, user_id);

    notify({
      type: "warning",
      code: "USER_OFFLINE",
      message: `User offline: ${user_id}`,
      target: "all",
    });

    return sendSuccess(res, {
      code: "USER_OFFLINE",
      message: "User set to offline",
      events: [
        createNotifyEvent({
          type: "warning",
          code: "USER_OFFLINE",
          message: `User offline: ${user_id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "USER_OFFLINE_FAILED",
      message: err.message,
    });
  }
});

export default router;
