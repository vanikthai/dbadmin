import { Router } from "express";
import users from "../../models/APP3/users.js";
import { notify } from "../../core/notifier.js";
import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";
import { sendSuccess, sendError, createNotifyEvent } from "../../core/response.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP3;
const router = Router();

/**
 * ------------------------------------------------
 * POST /users/create
 * API สำหรับสร้าง user ใหม่ (DB Server)
 * ------------------------------------------------
 */
router.post("/users/create", programDatabaseMiddleware, async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    //console.log("STEP 3: Missing username or password");

    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "Username and password required",
    });
  }

  try {
    /**
     * ใช้ database name จาก program registry
     * แทน req.db เพื่อลดปัญหา connection timeout
     */
    const databaseName = DEFAULT_DB;

    //console.log("STEP 4.1: Target database =", databaseName);

    const user = await users.addUser(
      databaseName,
      username,
      password,
      req.program, // ✅ เพิ่มตรงนี้
    );

    /**
     * broadcast notification
     */
    notify({
      type: "success",
      code: "USER_CREATED",
      message: `User created: ${username}`,
      target: "all",
    });

    /**
     * ป้องกัน password leak
     */
    const safeUser = {
      id: user.id,
      username: user.username,
    };

    return sendSuccess(res, {
      status: 201,
      code: "USER_CREATED",
      message: "User created successfully",
      data: safeUser,
      events: [
        createNotifyEvent({
          target: "user",
          type: "success",
          code: "USER_CREATED",
          message: `User created: ${username}`,
        }),
      ],
    });
  } catch (err) {
    //  console.error("STEP ERROR:", err);

    return sendError(res, {
      status: 500,
      code: "USER_CREATE_FAILED",
      message: err.message || "Failed to create user",
    });
  }
});

export default router;
