import { Router } from "express";
import userFacePhotos from "../../models/APP3/user_face_photos.js";

import { notify } from "../../core/notifier.js";

import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";

import { sendSuccess, sendError, createNotifyEvent } from "../../core/response.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP3;

const router = Router();

/**
 * 📄 routes/APP3/user_face_photos.js
 * Program: APP3
 */

/**
 * ---------------------------------------
 * GET /face-photo/:id
 * หา photo ด้วย photo_id
 * ---------------------------------------
 */
router.get("/face-photo/:id", programDatabaseMiddleware, async (req, res) => {
  const { id } = req.params;

  try {
    const databaseName = DEFAULT_DB;

    const data = await userFacePhotos.findById(databaseName, id);

    if (!data) {
      return sendError(res, {
        status: 404,
        code: "FACE_PHOTO_NOT_FOUND",
        message: "Face photo not found",
      });
    }

    return sendSuccess(res, {
      code: "FACE_PHOTO_FOUND",
      message: "Face photo retrieved",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "FACE_PHOTO_FETCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * ---------------------------------------
 * GET /face-photo/user/:user_id
 * ดึงรูปทั้งหมดของ user
 * ---------------------------------------
 */
router.get("/face-photo/user/:user_id", programDatabaseMiddleware, async (req, res) => {
  const { user_id } = req.params;

  try {
    const databaseName = DEFAULT_DB;

    const list = await userFacePhotos.findByUserId(databaseName, user_id);

    return sendSuccess(res, {
      code: "FACE_PHOTO_LIST",
      message: "Face photos retrieved",
      data: list,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "FACE_PHOTO_FETCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * ---------------------------------------
 * GET /face-photo
 * ดึงทั้งหมด
 * ---------------------------------------
 */
router.get("/face-photo", programDatabaseMiddleware, async (req, res) => {
  try {
    const databaseName = DEFAULT_DB;

    const list = await userFacePhotos.getAll(databaseName);

    return sendSuccess(res, {
      code: "FACE_PHOTO_LIST",
      message: "Face photos retrieved",
      data: list,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "FACE_PHOTO_FETCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * ---------------------------------------
 * POST /face-photo
 * เพิ่มรูปใบหน้า
 * ---------------------------------------
 */
router.post("/face-photo", programDatabaseMiddleware, async (req, res) => {
  const { user_id, filename, file_path, status } = req.body;

  if (!user_id || !filename || !file_path) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "user_id, filename, file_path required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    const photo_id = await userFacePhotos.addPhoto(databaseName, {
      user_id,
      filename,
      file_path,
      status,
    });

    notify({
      type: "success",
      code: "FACE_PHOTO_CREATED",
      message: `Face photo added (${photo_id})`,
      target: "all",
    });

    return sendSuccess(res, {
      code: "FACE_PHOTO_CREATED",
      message: "Face photo created successfully",
      data: {
        photo_id,
      },
      events: [
        createNotifyEvent({
          target: "user",
          type: "success",
          code: "FACE_PHOTO_CREATED",
          message: "Face photo uploaded",
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "FACE_PHOTO_CREATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ---------------------------------------
 * POST /face-photo/status
 * เปลี่ยนสถานะ
 * ---------------------------------------
 */
router.post("/face-photo/status", programDatabaseMiddleware, async (req, res) => {
  const { photo_id, status } = req.body;

  if (!photo_id || !status) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "photo_id and status required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    await userFacePhotos.updateStatus(databaseName, photo_id, status);

    notify({
      type: "warning",
      code: "FACE_PHOTO_UPDATED",
      message: `photo=${photo_id} status=${status}`,
      target: "all",
    });

    return sendSuccess(res, {
      code: "FACE_PHOTO_UPDATED",
      message: "Status updated successfully",
      events: [
        createNotifyEvent({
          target: "user",
          type: "warning",
          code: "FACE_PHOTO_UPDATED",
          message: "Face photo status updated",
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "FACE_PHOTO_UPDATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ---------------------------------------
 * DELETE /face-photo/:id
 * ลบรูป
 * ---------------------------------------
 */
router.delete("/face-photo/:id", programDatabaseMiddleware, async (req, res) => {
  const { id } = req.params;

  try {
    const databaseName = DEFAULT_DB;

    await userFacePhotos.deletePhoto(databaseName, id);

    notify({
      type: "error",
      code: "FACE_PHOTO_DELETED",
      message: `photo deleted ${id}`,
      target: "all",
    });

    return sendSuccess(res, {
      code: "FACE_PHOTO_DELETED",
      message: "Face photo deleted",
      events: [
        createNotifyEvent({
          target: "user",
          type: "error",
          code: "FACE_PHOTO_DELETED",
          message: "Face photo deleted",
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "FACE_PHOTO_DELETE_FAILED",
      message: err.message,
    });
  }
});

export default router;
