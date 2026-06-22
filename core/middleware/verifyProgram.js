/**
 * 🔐 Verify Program Identity
 * ตรวจสอบ PROGRAM_CODE และ API_TOKEN
 */

import ProgramRegistry from "../../models/SYSTEM/programRegistry.js";
import { notify } from "../notifier.js";

export async function verifyProgram(req, res, next) {

  try {

    const programCode =
      req.headers["x-program-code"] ||
      req.headers["program-code"];

    const apiToken =
      req.headers["x-api-token"] ||
      req.headers["api-token"];

    // ───────────────────────────────
    // Missing Credentials
    // ───────────────────────────────
    if (!programCode || !apiToken) {

      notify({
        type: "warning",
        code: "PROGRAM_AUTH_MISSING",
        message: "Program credentials missing",
        target: "security"
      });

      return res.status(401).json({
        success: false,
        code: "PROGRAM_AUTH_MISSING",
        message: "Missing program credentials"
      });

    }

    // ───────────────────────────────
    // Program Lookup
    // ───────────────────────────────
    const program = await ProgramRegistry.findByCode(programCode);

    if (!program) {

      notify({
        type: "warning",
        code: "PROGRAM_NOT_FOUND",
        message: `Program ${programCode} not registered`,
        target: "security"
      });

      return res.status(401).json({
        success: false,
        code: "PROGRAM_NOT_FOUND",
        message: "Program not registered"
      });

    }

    // ───────────────────────────────
    // Token Check
    // ───────────────────────────────
    if (program.api_token !== apiToken) {

      notify({
        type: "warning",
        code: "PROGRAM_INVALID_TOKEN",
        message: `Invalid token for ${programCode}`,
        target: "security"
      });

      return res.status(401).json({
        success: false,
        code: "PROGRAM_INVALID_TOKEN",
        message: "Invalid API token"
      });

    }

    // ───────────────────────────────
    // Active Check
    // ───────────────────────────────
    if (!program.is_active) {

      notify({
        type: "warning",
        code: "PROGRAM_DISABLED",
        message: `Program ${programCode} disabled`,
        target: "security"
      });

      return res.status(403).json({
        success: false,
        code: "PROGRAM_DISABLED",
        message: "Program is not active"
      });

    }

    // ───────────────────────────────
    // Success
    // ───────────────────────────────
    req.program = program;

    next();

  } catch (err) {

    notify({
      type: "error",
      code: "PROGRAM_AUTH_ERROR",
      message: err.message,
      target: "system"
    });

    return res.status(500).json({
      success: false,
      code: "PROGRAM_AUTH_ERROR",
      message: "Program authentication failed"
    });

  }

}