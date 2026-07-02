// 📄 File: routes/APP7/message.js

import { Router } from "express";

import message from "../../models/APP7/message.js";

import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";

import { sendSuccess, sendError, createNotifyEvent } from "../../core/response.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP7;

const router = Router();

/**
 * ➕ SEND MESSAGE
 * POST /message
 */
router.post("/message", programDatabaseMiddleware, async (req, res) => {
  const { room_id, sender_id, message_type, content, metadata, reply_message_id } = req.body;

  // Validation
  if (!Number.isInteger(Number(room_id)) || Number(room_id) <= 0) {
    return sendError(res, {
      status: 400,
      code: "INVALID_ROOM_ID",
      message: "Invalid room_id",
    });
  }

  if (!Number.isInteger(Number(sender_id)) || Number(sender_id) <= 0) {
    return sendError(res, {
      status: 400,
      code: "INVALID_SENDER_ID",
      message: "Invalid sender_id",
    });
  }

  if (typeof content !== "string") {
    return sendError(res, {
      status: 400,
      code: "INVALID_CONTENT",
      message: "Invalid content",
    });
  }

  try {
    // STEP 1 : Create Message
    const id = await message.addNew(DEFAULT_DB, {
      room_id: Number(room_id),
      sender_id: Number(sender_id),
      message_type: message_type || "text",
      content,
      metadata,
      reply_message_id,
    });

    // STEP 2 : Load Created Message
    const createdMessage = await message.findById(DEFAULT_DB, id);

    if (!createdMessage) {
      return sendError(res, {
        status: 404,
        code: "MESSAGE_NOT_FOUND",
        message: "Created message not found",
      });
    }

    // STEP 3 : Response
    return sendSuccess(res, {
      code: "MESSAGE_CREATED",
      message: "Message created",

      data: createdMessage,

      events: [
        createNotifyEvent({
          type: "success",
          code: "MESSAGE_CREATED",
          message: `Message created id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "MESSAGE_CREATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * 📋 LIST BY ROOM
 * GET /message/room/:room_id
 */
router.get("/message/room/:room_id", programDatabaseMiddleware, async (req, res) => {
  const room_id = Number(req.params.room_id);

  const before_id = req.query.before_id ? Number(req.query.before_id) : null;

  const after_id = req.query.after_id ? Number(req.query.after_id) : null;

  const limit = req.query.limit ? Number(req.query.limit) : 30;

  // Validation
  if (!room_id) {
    return sendError(res, {
      status: 400,
      code: "INVALID_ROOM_ID",
      message: "Invalid room_id",
    });
  }

  if (before_id !== null && Number.isNaN(before_id)) {
    return sendError(res, {
      status: 400,
      code: "INVALID_BEFORE_ID",
      message: "Invalid before_id",
    });
  }

  if (after_id !== null && Number.isNaN(after_id)) {
    return sendError(res, {
      status: 400,
      code: "INVALID_AFTER_ID",
      message: "Invalid after_id",
    });
  }

  if (!Number.isInteger(limit) || limit <= 0) {
    return sendError(res, {
      status: 400,
      code: "INVALID_LIMIT",
      message: "Invalid limit",
    });
  }

  try {
    const result = await message.listByRoom(DEFAULT_DB, room_id, before_id, after_id, limit);

    return sendSuccess(res, {
      code: "MESSAGE_LIST",
      message: "Messages retrieved",

      data: result.messages,

      pagination: {
        hasMore: result.hasMore,
        limit,
        before_id,
        after_id,
      },
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "MESSAGE_LIST_FAILED",
      message: err.message,
    });
  }
});

/**
 * 📋 RECENT MESSAGE
 * GET /message/recent/:room_id
 */
router.get("/message/recent/:room_id", programDatabaseMiddleware, async (req, res) => {
  const room_id = Number(req.params.room_id);

  const limit = req.query.limit ? Number(req.query.limit) : 50;

  if (!room_id) {
    return sendError(res, {
      status: 400,
      code: "INVALID_ROOM_ID",
      message: "Invalid room_id",
    });
  }

  if (!Number.isInteger(limit) || limit <= 0) {
    return sendError(res, {
      status: 400,
      code: "INVALID_LIMIT",
      message: "Invalid limit",
    });
  }

  try {
    const result = await message.listByRoom(DEFAULT_DB, room_id, null, null, limit);

    return sendSuccess(res, {
      code: "MESSAGE_RECENT",
      message: "Recent messages retrieved",

      data: result.messages,

      pagination: {
        hasMore: result.hasMore,
        limit,
      },
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "MESSAGE_RECENT_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔍 FIND BY ID
 * GET /message/detail/:id
 */
router.get("/message/detail/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  // Validation
  if (!Number.isInteger(id) || id <= 0) {
    return sendError(res, {
      status: 400,
      code: "INVALID_MESSAGE_ID",
      message: "Invalid message id",
    });
  }

  try {
    const data = await message.findById(DEFAULT_DB, id);

    if (!data) {
      return sendError(res, {
        status: 404,
        code: "MESSAGE_NOT_FOUND",
        message: "Message not found",
      });
    }

    return sendSuccess(res, {
      code: "MESSAGE_FOUND",
      message: "Message retrieved",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "MESSAGE_FETCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * 📋 LIST BY SENDER
 * GET /message/user/:sender_id
 */
router.get("/message/user/:sender_id", programDatabaseMiddleware, async (req, res) => {
  const sender_id = Number(req.params.sender_id);

  const limit = req.query.limit ? Number(req.query.limit) : null;

  // Validation
  if (!Number.isInteger(sender_id) || sender_id <= 0) {
    return sendError(res, {
      status: 400,
      code: "INVALID_SENDER_ID",
      message: "Invalid sender_id",
    });
  }

  if (limit !== null && (!Number.isInteger(limit) || limit <= 0)) {
    return sendError(res, {
      status: 400,
      code: "INVALID_LIMIT",
      message: "Invalid limit",
    });
  }

  try {
    const data = await message.listBySender(DEFAULT_DB, sender_id, limit);

    return sendSuccess(res, {
      code: "MESSAGE_SENDER_LIST",
      message: "Sender messages retrieved",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "MESSAGE_SENDER_FAILED",
      message: err.message,
    });
  }
});

/**
 * ✏️ UPDATE
 * PUT /message/:id
 */
router.put("/message/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  const { content, metadata } = req.body;

  // Validation
  if (!Number.isInteger(id) || id <= 0) {
    return sendError(res, {
      status: 400,
      code: "INVALID_MESSAGE_ID",
      message: "Invalid message id",
    });
  }

  if (typeof content !== "string") {
    return sendError(res, {
      status: 400,
      code: "INVALID_CONTENT",
      message: "Invalid content",
    });
  }

  try {
    // STEP 1 : Update
    await message.update(DEFAULT_DB, id, {
      content,
      metadata,
    });

    // STEP 2 : Load Updated Message
    const updatedMessage = await message.findById(DEFAULT_DB, id);

    if (!updatedMessage) {
      return sendError(res, {
        status: 404,
        code: "MESSAGE_NOT_FOUND",
        message: "Message not found",
      });
    }

    return sendSuccess(res, {
      code: "MESSAGE_UPDATED",
      message: "Message updated",

      data: updatedMessage,

      events: [
        createNotifyEvent({
          type: "success",
          code: "MESSAGE_UPDATED",
          message: `Message updated id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "MESSAGE_UPDATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🗑️ SOFT DELETE
 * DELETE /message/soft/:id
 */
router.delete("/message/soft/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  // Validation
  if (!Number.isInteger(id) || id <= 0) {
    return sendError(res, {
      status: 400,
      code: "INVALID_MESSAGE_ID",
      message: "Invalid message id",
    });
  }

  try {
    // ตรวจสอบว่ามีข้อความหรือไม่
    const currentMessage = await message.findById(DEFAULT_DB, id);

    if (!currentMessage) {
      return sendError(res, {
        status: 404,
        code: "MESSAGE_NOT_FOUND",
        message: "Message not found",
      });
    }

    // Soft Delete
    await message.softDelete(DEFAULT_DB, id);

    return sendSuccess(res, {
      code: "MESSAGE_SOFT_DELETED",

      message: "Message soft deleted",

      data: {
        id,
      },

      events: [
        createNotifyEvent({
          type: "warning",
          code: "MESSAGE_SOFT_DELETED",
          message: `Message soft deleted id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "MESSAGE_SOFT_DELETE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ❌ DELETE
 * DELETE /message/:id
 */
router.delete("/message/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  // Validation
  if (!Number.isInteger(id) || id <= 0) {
    return sendError(res, {
      status: 400,
      code: "INVALID_MESSAGE_ID",
      message: "Invalid message id",
    });
  }

  try {
    // ตรวจสอบว่ามีข้อความหรือไม่
    const currentMessage = await message.findById(DEFAULT_DB, id);

    if (!currentMessage) {
      return sendError(res, {
        status: 404,
        code: "MESSAGE_NOT_FOUND",
        message: "Message not found",
      });
    }

    // Hard Delete
    await message.delete(DEFAULT_DB, id);

    return sendSuccess(res, {
      code: "MESSAGE_DELETED",
      message: "Message deleted",

      data: {
        id,
      },

      events: [
        createNotifyEvent({
          type: "error",
          code: "MESSAGE_DELETED",
          message: `Message deleted id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "MESSAGE_DELETE_FAILED",
      message: err.message,
    });
  }
});

export default router;
