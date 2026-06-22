import { Router } from "express";
import users from "../../models/APP3/users.js";
import { notify } from "../../core/notifier.js";
import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";
import { sendSuccess, sendError, createNotifyEvent } from "../../core/response.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP3;

const router = Router();

/**
 * routes/APP3/users.js
 * Program: APP3
 * Database: MySQL (Dynamic per databaseName or req.db)
 * ------------------------------------------------
 * GET /users/:id
 * หา user ด้วย id
 * ------------------------------------------------
 */
router.get("/users/:id", programDatabaseMiddleware, async (req, res) => {
  const { id } = req.params;

  try {
    const databaseName = DEFAULT_DB;

    const user = await users.findById(databaseName, id);

    if (!user) {
      return sendError(res, {
        status: 404,
        code: "USER_NOT_FOUND",
        message: "User not found",
      });
    }

    return sendSuccess(res, {
      code: "USER_FOUND",
      message: "User retrieved successfully",
      data: user,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "USER_FETCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * ------------------------------------------------
 * GET /users/username/:username
 * หา user ด้วย username
 * ------------------------------------------------
 */
router.get("/users/username/:username", programDatabaseMiddleware, async (req, res) => {
  const { username } = req.params;

  try {
    const databaseName = DEFAULT_DB;

    const user = await users.findByUsername(
      databaseName,
      username,
      req.program, // ✅ สำคัญ
    );

    if (!user) {
      return sendError(res, {
        status: 404,
        code: "USER_NOT_FOUND",
        message: "User not found",
      });
    }

    delete user.password;

    return sendSuccess(res, {
      code: "USER_FOUND",
      message: "User retrieved successfully",
      data: user,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "USER_FETCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * ------------------------------------------------
 * POST /users/login
 * validate password
 * ------------------------------------------------
 */
router.post("/users/login", programDatabaseMiddleware, async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "Username and password required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    const user = await users.validatePassword(databaseName, username, password, req.program);

    if (!user) {
      return sendError(res, {
        status: 401,
        code: "INVALID_CREDENTIALS",
        message: "Invalid username or password",
      });
    }

    delete user.password;

    notify({
      type: "info",
      code: "USER_LOGIN",
      message: `User login: ${username}`,
      target: "all",
    });

    return sendSuccess(res, {
      code: "LOGIN_SUCCESS",
      message: "Login successful",
      data: user,
      events: [
        createNotifyEvent({
          target: "user",
          type: "info",
          code: "USER_LOGIN",
          message: `User login: ${username}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "LOGIN_FAILED",
      message: err.message,
    });
  }
});

/**
 * ------------------------------------------------
 * DELETE /users/:username
 * ลบ user
 * ------------------------------------------------
 */
router.delete("/users/:username", programDatabaseMiddleware, async (req, res) => {
  const { username } = req.params;

  try {
    const databaseName = DEFAULT_DB;

    await users.deleteUser(databaseName, username);

    notify({
      type: "error",
      code: "USER_DELETED",
      message: `User deleted: ${username}`,
      target: "all",
    });

    return sendSuccess(res, {
      code: "USER_DELETED",
      message: "User deleted successfully",
      events: [
        createNotifyEvent({
          target: "user",
          type: "error",
          code: "USER_DELETED",
          message: `User deleted: ${username}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "USER_DELETE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ------------------------------------------------
 * GET /users
 * last 20 users
 * ------------------------------------------------
 */
router.get("/users", programDatabaseMiddleware, async (req, res) => {
  try {
    const databaseName = DEFAULT_DB;

    const usersList = await users.getLastUsers(
      databaseName,
      req.program, // 🔥 สำคัญ
    );

    return sendSuccess(res, {
      code: "USERS_LIST",
      message: "Users retrieved successfully",
      data: usersList,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "USERS_FETCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * ------------------------------------------------
 * POST /users/update-role
 * update user role
 * ------------------------------------------------
 */
router.post("/users/update-role", programDatabaseMiddleware, async (req, res) => {
  const { username, role } = req.body;

  console.log("🔵 UPDATE ROLE REQUEST:", username, role);

  if (!username || !role) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "Username and role required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    const updatedUser = await users.updateRole(databaseName, username, role);

    notify({
      type: "warning",
      code: "USER_ROLE_UPDATED",
      message: `User role updated: ${username} → ${role}`,
      target: "all",
    });

    return sendSuccess(res, {
      code: "USER_ROLE_UPDATED",
      message: "User role updated successfully",
      data: updatedUser,
      events: [
        createNotifyEvent({
          target: "user",
          type: "warning",
          code: "USER_ROLE_UPDATED",
          message: `User role updated: ${username} → ${role}`,
        }),
      ],
    });
  } catch (err) {
    console.error("🔴 UPDATE ROLE ERROR:", err.message);

    return sendError(res, {
      status: 500,
      code: "USER_ROLE_UPDATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ------------------------------------------------
 * POST /users/update-username
 * update username by id
 * ------------------------------------------------
 */
router.post("/users/update-username", programDatabaseMiddleware, async (req, res) => {
  const { id, username } = req.body;

  if (!id || !username) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "User id and username required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    await users.updateUsernameById(databaseName, id, username);

    notify({
      type: "warning",
      code: "USER_USERNAME_UPDATED",
      message: `Username updated: user_id=${id} → ${username}`,
      target: "all",
    });

    return sendSuccess(res, {
      code: "USER_USERNAME_UPDATED",
      message: "Username updated successfully",
      events: [
        createNotifyEvent({
          target: "user",
          type: "warning",
          code: "USER_USERNAME_UPDATED",
          message: `Username updated: user_id=${id} → ${username}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "USER_USERNAME_UPDATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ------------------------------------------------
 * POST /users/update-profile-picture
 * update profile picture by id
 * ------------------------------------------------
 */
router.post("/users/update-profile-picture", programDatabaseMiddleware, async (req, res) => {
  const { id, profile_picture } = req.body;

  if (!id || !profile_picture) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "User id and profile_picture required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    await users.updateProfilePictureById(databaseName, id, profile_picture);

    notify({
      type: "warning",
      code: "USER_PROFILE_PICTURE_UPDATED",
      message: `Profile picture updated: user_id=${id}`,
      target: "all",
    });

    return sendSuccess(res, {
      code: "USER_PROFILE_PICTURE_UPDATED",
      message: "Profile picture updated successfully",
      events: [
        createNotifyEvent({
          target: "user",
          type: "warning",
          code: "USER_PROFILE_PICTURE_UPDATED",
          message: `Profile picture updated: user_id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "USER_PROFILE_PICTURE_UPDATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ------------------------------------------------
 * POST /users/update-unit
 * update id_unit by id
 * ------------------------------------------------
 */
router.post("/users/update-unit", programDatabaseMiddleware, async (req, res) => {
  const { id, id_unit } = req.body;

  if (!id) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "User id required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    await users.updateUnitById(databaseName, id, id_unit);

    notify({
      type: "warning",
      code: "USER_UNIT_UPDATED",
      message: `User unit updated: user_id=${id} → ${id_unit}`,
      target: "all",
    });

    return sendSuccess(res, {
      code: "USER_UNIT_UPDATED",
      message: "User unit updated successfully",
      events: [
        createNotifyEvent({
          target: "user",
          type: "warning",
          code: "USER_UNIT_UPDATED",
          message: `User unit updated: user_id=${id} → ${id_unit}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "USER_UNIT_UPDATE_FAILED",
      message: err.message,
    });
  }
});

// ------------------------------------------------
// POST /users/update-description
// update description by id
// ------------------------------------------------

router.post("/users/update-description", programDatabaseMiddleware, async (req, res) => {
  const { id, description } = req.body;

  // ✅ validate แบบเหมาะกับ backend
  if (!id) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "Missing user id",
    });
  }

  if (!description || typeof description !== "object" || Array.isArray(description)) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "Description must be an object",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    await users.updateDescription(databaseName, id, description);

    // ❗ ไม่ต้อง notify ซ้ำ (model ทำแล้ว)
    return sendSuccess(res, {
      message: "Description updated successfully",
      data: null,
      events: [
        createNotifyEvent("USER_DESCRIPTION_UPDATED", {
          id,
          description,
        }),
      ],
    });
  } catch (err) {
    console.error("🔴 ROUTER ERROR:", err);

    return sendError(res, {
      status: 500,
      code: "UPDATE_DESCRIPTION_FAILED",
      message: err.message,
    });
  }
});

export default router;
