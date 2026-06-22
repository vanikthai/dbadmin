import { Router } from "express";

import FaceAuthService from "../../models/APP3/face_auth_service.js";
import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";

import { sendSuccess, sendError } from "../../core/response.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP3;

const router = Router();

/**

* ============================================================
* 📄 routes/APP3/face_auth.js
* Program: APP3
* ============================================================
*
* Function Index
*
* 1. POST /face-auth/verify
*
* Face Recognition Mode
* * รับ current_embedding
* * ไม่ใช้ user_id
* * ค้นหาผู้ใช้จากใบหน้า
*
* ============================================================
  */
router.post("/face-auth/verify", programDatabaseMiddleware, async (req, res) => {
  try {
    const databaseName = DEFAULT_DB;

    const { current_embedding } = req.body;

    if (!Array.isArray(current_embedding)) {
      return sendError(res, {
        status: 400,
        code: "EMBEDDING_REQUIRED",
        message: "current_embedding must be an array",
      });
    }

    console.log("=================================");
    console.log("📸 FACE VERIFY REQUEST");
    console.log("EMBEDDING LENGTH =", current_embedding.length);
    console.log("EMBEDDING HEAD =", current_embedding.slice(0, 10));
    console.log("PROGRAM =", req.program?.program_code);
    console.log("=================================");
    const result = await FaceAuthService.verifyFace(
      databaseName,
      {
        current_embedding,
        threshold: req.body.threshold ?? 0.55,
        ip_address: req.ip,
        user_agent: req.get("user-agent"),
      },
      req.program,
    );

    return sendSuccess(res, {
      code: result.success ? "FACE_VERIFY_SUCCESS" : "FACE_VERIFY_FAILED",

      message: result.success ? "Face verified successfully" : "Face verification failed",

      data: result,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "FACE_VERIFY_ERROR",
      message: err.message,
    });
  }
});
export default router;
