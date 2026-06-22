/**
 * 📄 File: routes/programRegistry.js
 * Program: SYSTEM
 */

import express from "express";
import ProgramRegistry from "../models/SYSTEM/programRegistry.js";
import { notify } from "../core/notifier.js";

const router = express.Router();

/**
 * ───────────────────────────────
 * 📄 Render Program Registry Page
 * GET /programs/view
 * ───────────────────────────────
 */
router.get("/view", (req, res) => {

  res.render("programs", {
    title: "Program Registry"
  });

});


/**
 * ───────────────────────────────
 * 📌 Get All Programs
 * GET /programs
 * ───────────────────────────────
 */
router.get("/", async (req, res) => {

  try {

    const programs = await ProgramRegistry.getAll();

    notify({
      type: "info",
      code: "PROGRAM_LIST_FETCHED",
      message: "Program list retrieved",
      target: "all",
    });

    res.json({
      success: true,
      data: programs
    });

  } catch (err) {

    notify({
      type: "error",
      code: "PROGRAM_LIST_FAILED",
      message: err.message,
      target: "all",
    });

    res.status(500).json({
      success: false,
      message: err.message
    });

  }

});


/**
 * ───────────────────────────────
 * 📌 Get Program By Code
 * GET /programs/:code
 * ───────────────────────────────
 */
router.get("/:code", async (req, res) => {

  try {

    const program = await ProgramRegistry.findByCode(req.params.code);

    if (!program) {

      notify({
        type: "warning",
        code: "PROGRAM_NOT_FOUND",
        message: `Program ${req.params.code} not found`,
        target: "all",
      });

      return res.status(404).json({
        success: false,
        message: "Program not found"
      });

    }

    res.json({
      success: true,
      data: program
    });

  } catch (err) {

    notify({
      type: "error",
      code: "PROGRAM_FETCH_FAILED",
      message: err.message,
      target: "all",
    });

    res.status(500).json({
      success: false,
      message: err.message
    });

  }

});


/**
 * ───────────────────────────────
 * 📌 Create Program
 * POST /programs
 * ───────────────────────────────
 */
router.post("/", async (req, res) => {

  try {

    const {
      program_code,
      db_host,
      db_port,
      db_name,
      db_user,
      db_password
    } = req.body;

    if (!program_code || !db_host || !db_name || !db_user || !db_password) {

      notify({
        type: "warning",
        code: "PROGRAM_CREATE_INVALID",
        message: "Missing required fields",
        target: "all",
      });

      return res.status(400).json({
        success: false,
        message: "Missing required fields"
      });

    }

    const program = await ProgramRegistry.createProgram(req.body);

    notify({
      type: "success",
      code: "PROGRAM_CREATED",
      message: `Program ${program_code} created`,
      target: "all",
    });

    res.status(201).json({
      success: true,
      data: program
    });

  } catch (err) {

    notify({
      type: "error",
      code: "PROGRAM_CREATE_FAILED",
      message: err.message,
      target: "all",
    });

    res.status(400).json({
      success: false,
      message: err.message
    });

  }

});


/**
 * ───────────────────────────────
 * 📌 Activate / Deactivate Program
 * PATCH /programs/:code/status
 * ───────────────────────────────
 */
router.patch("/:code/status", async (req, res) => {

  try {

    const { is_active } = req.body;

    await ProgramRegistry.setActive(
      req.params.code,
      Boolean(is_active)
    );

    notify({
      type: "info",
      code: "PROGRAM_STATUS_UPDATED",
      message: `Program ${req.params.code} status changed`,
      target: "all",
    });

    res.json({
      success: true
    });

  } catch (err) {

    notify({
      type: "error",
      code: "PROGRAM_STATUS_UPDATE_FAILED",
      message: err.message,
      target: "all",
    });

    res.status(400).json({
      success: false,
      message: err.message
    });

  }

});


/**
 * ───────────────────────────────
 * 🔑 Regenerate API Token
 * PATCH /programs/:code/token
 * ───────────────────────────────
 */
router.patch("/:code/token", async (req, res) => {

  try {

    const program =
      await ProgramRegistry.regenerateApiToken(req.params.code);

    notify({
      type: "info",
      code: "PROGRAM_TOKEN_ROTATED",
      message: `API token rotated for ${req.params.code}`,
      target: "all",
    });

    res.json({
      success: true,
      data: {
        api_token: program.api_token
      }
    });

  } catch (err) {

    notify({
      type: "error",
      code: "PROGRAM_TOKEN_ROTATE_FAILED",
      message: err.message,
      target: "all",
    });

    res.status(400).json({
      success: false,
      message: err.message
    });

  }

});


/**
 * ───────────────────────────────
 * 🔐 Regenerate Secret Key
 * PATCH /programs/:code/secret
 * ───────────────────────────────
 */
router.patch("/:code/secret", async (req, res) => {

  try {

    const program =
      await ProgramRegistry.regenerateSecretKey(req.params.code);

    notify({
      type: "info",
      code: "PROGRAM_SECRET_ROTATED",
      message: `Secret key rotated for ${req.params.code}`,
      target: "all",
    });

    res.json({
      success: true,
      data: {
        secret_key: program.secret_key
      }
    });

  } catch (err) {

    notify({
      type: "error",
      code: "PROGRAM_SECRET_ROTATE_FAILED",
      message: err.message,
      target: "all",
    });

    res.status(400).json({
      success: false,
      message: err.message
    });

  }

});


/**
 * ───────────────────────────────
 * 📌 Delete Program
 * DELETE /programs/:code
 * ───────────────────────────────
 */
router.delete("/:code", async (req, res) => {

  try {

    await ProgramRegistry.deleteProgram(req.params.code);

    notify({
      type: "warning",
      code: "PROGRAM_DELETED",
      message: `Program ${req.params.code} removed`,
      target: "all",
    });

    res.json({
      success: true
    });

  } catch (err) {

    notify({
      type: "error",
      code: "PROGRAM_DELETE_FAILED",
      message: err.message,
      target: "all",
    });

    res.status(400).json({
      success: false,
      message: err.message
    });

  }

});


export default router;