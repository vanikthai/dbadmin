import { Router } from "express";
import userFaceEmbeddings from "../../models/APP3/user_face_embeddings.js";

import { notify } from "../../core/notifier.js";

import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";

import { sendSuccess, sendError, createNotifyEvent } from "../../core/response.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP3;

const router = Router();

/**
 * 📄 routes/APP3/user_face_embeddings.js
 * Program: APP3
 */

/**
 * ---------------------------------------
 * GET /face-embedding/:id
 * ---------------------------------------
 */
router.get("/face-embedding/:id", programDatabaseMiddleware, async (req, res) => {
  const { id } = req.params;

  try {
    const databaseName = DEFAULT_DB;

    const data = await userFaceEmbeddings.findById(databaseName, id);

    if (!data) {
      return sendError(res, {
        status: 404,
        code: "FACE_EMBEDDING_NOT_FOUND",
        message: "Embedding not found",
      });
    }

    return sendSuccess(res, {
      code: "FACE_EMBEDDING_FOUND",
      message: "Embedding retrieved",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "FACE_EMBEDDING_FETCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * ---------------------------------------
 * GET /face-embedding/user/:user_id
 * ---------------------------------------
 */
router.get("/face-embedding/user/:user_id", programDatabaseMiddleware, async (req, res) => {
  const { user_id } = req.params;

  try {
    const databaseName = DEFAULT_DB;

    const list = await userFaceEmbeddings.findByUserId(databaseName, user_id);

    return sendSuccess(res, {
      code: "FACE_EMBEDDING_LIST",
      message: "Embeddings retrieved",
      data: list,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "FACE_EMBEDDING_FETCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * ---------------------------------------
 * GET /face-embedding
 * ---------------------------------------
 */
router.get("/face-embedding", programDatabaseMiddleware, async (req, res) => {
  try {
    const databaseName = DEFAULT_DB;

    const list = await userFaceEmbeddings.getAll(databaseName);

    return sendSuccess(res, {
      code: "FACE_EMBEDDING_LIST",
      message: "Embeddings retrieved",
      data: list,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "FACE_EMBEDDING_FETCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * ---------------------------------------
 * POST /face-embedding
 * ---------------------------------------
 */
router.post("/face-embedding", programDatabaseMiddleware, async (req, res) => {
  const { user_id, photo_id, embedding, model_name, version } = req.body;

  if (!user_id || !embedding) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "user_id and embedding required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    const embedding_id = await userFaceEmbeddings.addEmbedding(
      databaseName,
      {
        user_id,
        photo_id,
        embedding,
        model_name,
        version,
      },
      req.program, // 🔥 ส่ง program เข้า model
    );

    notify({
      type: "success",
      code: "FACE_EMBEDDING_CREATED",
      message: `Embedding created (${embedding_id})`,
      target: "all",
    });

    return sendSuccess(res, {
      code: "FACE_EMBEDDING_CREATED",
      message: "Embedding created successfully",
      data: {
        embedding_id,
      },
      events: [
        createNotifyEvent({
          target: "user",
          type: "success",
          code: "FACE_EMBEDDING_CREATED",
          message: "Face embedding saved",
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "FACE_EMBEDDING_CREATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ---------------------------------------
 * DELETE /face-embedding/:id
 * ---------------------------------------
 */
router.delete("/face-embedding/:id", programDatabaseMiddleware, async (req, res) => {
  const { id } = req.params;

  try {
    const databaseName = DEFAULT_DB;

    await userFaceEmbeddings.deleteEmbedding(databaseName, id);

    notify({
      type: "error",
      code: "FACE_EMBEDDING_DELETED",
      message: `embedding deleted ${id}`,
      target: "all",
    });

    return sendSuccess(res, {
      code: "FACE_EMBEDDING_DELETED",
      message: "Embedding deleted",
      events: [
        createNotifyEvent({
          target: "user",
          type: "error",
          code: "FACE_EMBEDDING_DELETED",
          message: "Face embedding deleted",
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "FACE_EMBEDDING_DELETE_FAILED",
      message: err.message,
    });
  }
});

export default router;
