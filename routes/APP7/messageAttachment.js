// 📄 File: routes/APP7/messageAttachment.js

import { Router } from "express";

import messageAttachment from "../../models/APP7/messageAttachment.js";

import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";

import { sendSuccess, sendError, createNotifyEvent } from "../../core/response.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP7;

const router = Router();

/**
 * 📋 LIST ALL
 * GET /message-attachment
 */
router.get("/message-attachment", programDatabaseMiddleware, async (req, res) => {
  try {
    const data = await messageAttachment.list(DEFAULT_DB);

    return sendSuccess(res, {
      code: "ATTACHMENT_LIST",
      message: "Attachment list retrieved",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "ATTACHMENT_LIST_FAILED",
      message: err.message,
    });
  }
});

/**
 * 📋 LIST BY MESSAGE
 * GET /message-attachment/message/:message_id
 */
router.get("/message-attachment/message/:message_id", programDatabaseMiddleware, async (req, res) => {
  const message_id = Number(req.params.message_id);

  try {
    const data = await messageAttachment.listByMessage(DEFAULT_DB, message_id);

    return sendSuccess(res, {
      code: "ATTACHMENT_MESSAGE_LIST",
      message: "Message attachments retrieved",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "ATTACHMENT_MESSAGE_LIST_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔍 FIND BY ID
 * GET /message-attachment/detail/:id
 */
router.get("/message-attachment/detail/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  try {
    const data = await messageAttachment.findById(DEFAULT_DB, id);

    if (!data) {
      return sendError(res, {
        status: 404,
        code: "ATTACHMENT_NOT_FOUND",
        message: "Attachment not found",
      });
    }

    return sendSuccess(res, {
      code: "ATTACHMENT_FOUND",
      message: "Attachment retrieved",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "ATTACHMENT_FETCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * ➕ ADD ATTACHMENT
 * POST /message-attachment
 */
router.post("/message-attachment", programDatabaseMiddleware, async (req, res) => {
  const { message_id, file_name, original_name, file_path, mime_type, file_size, metadata } = req.body;

  if (!message_id || !file_name || !file_path) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "message_id, file_name and file_path required",
    });
  }

  try {
    const id = await messageAttachment.addNew(DEFAULT_DB, {
      message_id,
      file_name,
      original_name,
      file_path,
      mime_type,
      file_size,
      metadata,
    });

    return sendSuccess(res, {
      code: "ATTACHMENT_CREATED",
      message: "Attachment created",
      data: {
        attachment_id: id,
      },

      events: [
        createNotifyEvent({
          type: "success",
          code: "ATTACHMENT_CREATED",
          message: `Attachment created id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "ATTACHMENT_CREATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ✏️ UPDATE
 * PUT /message-attachment/:id
 */
router.put("/message-attachment/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  try {
    await messageAttachment.update(DEFAULT_DB, id, req.body);

    return sendSuccess(res, {
      code: "ATTACHMENT_UPDATED",
      message: "Attachment updated",

      events: [
        createNotifyEvent({
          type: "success",
          code: "ATTACHMENT_UPDATED",
          message: `Attachment updated id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "ATTACHMENT_UPDATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ❌ DELETE
 * DELETE /message-attachment/:id
 */
router.delete("/message-attachment/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  try {
    await messageAttachment.delete(DEFAULT_DB, id);

    return sendSuccess(res, {
      code: "ATTACHMENT_DELETED",
      message: "Attachment deleted",

      events: [
        createNotifyEvent({
          type: "error",
          code: "ATTACHMENT_DELETED",
          message: `Attachment deleted id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "ATTACHMENT_DELETE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ❌ DELETE BY MESSAGE
 * DELETE /message-attachment/message/:message_id
 */
router.delete("/message-attachment/message/:message_id", programDatabaseMiddleware, async (req, res) => {
  const message_id = Number(req.params.message_id);

  try {
    await messageAttachment.deleteByMessage(DEFAULT_DB, message_id);

    return sendSuccess(res, {
      code: "ATTACHMENTS_DELETED",
      message: "Message attachments deleted",
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "ATTACHMENTS_DELETE_FAILED",
      message: err.message,
    });
  }
});

export default router;
