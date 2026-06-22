/**
 * ============================================================
 * File: routes/db_client_connex.js
 * Purpose:
 * - Client handshake with DB server
 * - Verify program credentials
 * - Establish database connection
 * ============================================================
 */

import express from "express";
import { programDatabaseMiddleware } from "../middleware/programDatabaseMiddleware.js";

const router = express.Router();

/**
 * ------------------------------------------------------------
 * DB Client Connection Endpoint
 * ------------------------------------------------------------
 * Header required:
 *   x-program-id
 *   x-program-key
 *
 * Response:
 *   success: true
 *   program info
 *   database name
 */
router.post(
  "/connect",
  programDatabaseMiddleware,
  async (req, res) => {

    try {

      const program = req.program;

      return res.json({
        success: true,
        code: "PROGRAM_DB_CONNECTED",
        message: "Database connection established",
        data: {
          program_code: program.program_code,
          database: program.db_name,
          host: program.db_host
        },
        time: Date.now()
      });

    } catch (err) {

      return res.status(500).json({
        success: false,
        code: "PROGRAM_DB_CONNECT_FAILED",
        message: err.message
      });

    }

  }
);

export default router;