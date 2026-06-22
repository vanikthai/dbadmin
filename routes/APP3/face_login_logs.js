import { Router } from "express";
import faceLoginLogs from "../../models/APP3/face_login_logs.js";
import Users from "../../models/APP3/users.js";

import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";

import { sendSuccess, sendError } from "../../core/response.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP3;

const router = Router();

/**
 * 📄 routes/APP3/face_login_logs.js
 * Program: APP3
 */

/**
 * ---------------------------------------
 * GET /face-login-log
 * ---------------------------------------
 */
router.get("/face-login-log", programDatabaseMiddleware, async (req, res) => {
  try {
    const databaseName = DEFAULT_DB;

    const logs = await faceLoginLogs.getAll(databaseName);

    const data = await Promise.all(
      logs.map(async (log) => {
        const user = await Users.findById(databaseName, log.user_id);

        if (user) {
          delete user.password;
        }

        return {
          ...log,
          user,
        };
      }),
    );

    return sendSuccess(res, {
      code: "FACE_LOGIN_LOG_LIST",
      message: "Logs retrieved",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "FACE_LOGIN_LOG_FETCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * ---------------------------------------
 * GET /face-login-log/user/:user_id
 * ---------------------------------------
 */
router.get("/face-login-log/user/:user_id", programDatabaseMiddleware, async (req, res) => {
  const { user_id } = req.params;

  try {
    const databaseName = req.program?.db_name || "mobie";

    const logs = await faceLoginLogs.findByUserId(databaseName, user_id);

    const user = await Users.findById(databaseName, user_id);

    if (user) {
      delete user.password;
    }

    return sendSuccess(res, {
      code: "FACE_LOGIN_LOG_LIST",
      message: "Logs retrieved",
      data: {
        user,
        logs,
      },
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "FACE_LOGIN_LOG_FETCH_FAILED",
      message: err.message,
    });
  }
});

export default router;
