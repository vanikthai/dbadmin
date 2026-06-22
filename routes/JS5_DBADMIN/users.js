/**
 * 📄 File: routes/JS5_DBADMIN/users.js
 * Program: JS5_DBADMIN
 */

import express from "express";
import Users from "../../models/JS5_DBADMIN/users.js";
import { notify } from "../../core/notifier.js";

const router = express.Router();

/**
 * Middleware: Require databaseName
 */
function requireDatabase(req, res, next) {
  const { database } = req.body;

  if (!database) {

    notify({
      type: "warning",
      code: "DATABASE_REQUIRED",
      message: "Database name is required",
      target: "all",
    });

    return res.status(400).json({
      success: false,
      message: "Database name is required"
    });
  }

  req.databaseName = database;
  next();
}

/**
 * ───────────────────────────────
 * 📌 Create User
 * POST /js5/users
 * ───────────────────────────────
 */
router.post(
  "/",
  requireDatabase,
  async (req, res) => {

    try {

      const { username, password } = req.body;

      if (!username || !password) {

        notify({
          type: "warning",
          code: "USER_CREATE_INVALID_INPUT",
          message: "Username and password are required",
          target: "all",
        });

        return res.status(400).json({
          success: false,
          message: "Username and password are required"
        });
      }

      const user = await Users.addUser(
        req.databaseName,
        username,
        password
      );

      notify({
        type: "success",
        code: "USER_CREATE_SUCCESS_ROUTE",
        message: `Route: User ${username} created successfully`,
        target: "all",
      });

      res.json({
        success: true,
        data: user
      });

    } catch (err) {

      notify({
        type: "error",
        code: "USER_CREATE_FAILED_ROUTE",
        message: err.message,
        target: "all",
      });

      res.status(400).json({
        success: false,
        message: err.message
      });

    }
  }
);

/**
 * ───────────────────────────────
 * 📌 Login
 * POST /js5/users/login
 * ───────────────────────────────
 */
router.post(
  "/login",
  requireDatabase,
  async (req, res) => {

    try {

      const { username, password } = req.body;

      const user = await Users.validatePassword(
        req.databaseName,
        username,
        password
      );

      if (!user) {

        notify({
          type: "warning",
          code: "LOGIN_FAILED",
          message: `Login failed for ${username}`,
          target: "all",
        });

        return res.status(401).json({
          success: false,
          message: "Invalid credentials"
        });
      }

      notify({
        type: "success",
        code: "LOGIN_SUCCESS",
        message: `User ${username} logged in`,
        target: "all",
      });

      res.json({
        success: true,
        data: user
      });

    } catch (err) {

      notify({
        type: "error",
        code: "LOGIN_ERROR",
        message: err.message,
        target: "all",
      });

      res.status(500).json({
        success: false,
        message: err.message
      });

    }

  }
);

/**
 * ───────────────────────────────
 * 📌 Delete User
 * DELETE /js5/users/:username
 * ───────────────────────────────
 */
router.delete(
  "/:username",
  requireDatabase,
  async (req, res) => {

    try {

      await Users.deleteUser(
        req.databaseName,
        req.params.username
      );

      notify({
        type: "info",
        code: "USER_DELETE_SUCCESS_ROUTE",
        message: `Route: User ${req.params.username} deleted`,
        target: "all",
      });

      res.json({
        success: true
      });

    } catch (err) {

      notify({
        type: "error",
        code: "USER_DELETE_FAILED_ROUTE",
        message: err.message,
        target: "all",
      });

      res.status(400).json({
        success: false,
        message: err.message
      });

    }

  }
);

export default router;