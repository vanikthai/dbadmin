// 📄 File: routes/APP7/messageRead.js

import { Router } from "express";

import messageRead from "../../models/APP7/messageRead.js";

import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";

import { sendSuccess, sendError, createNotifyEvent } from "../../core/response.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP7;

const router = Router();

/**
 * 📋 LIST BY MESSAGE
 * GET /message-read/message/:message_id
 */

router.get("/message-read/message/:message_id", programDatabaseMiddleware, async (req, res) => {
  const message_id = Number(req.params.message_id);

  try {
    const data = await messageRead.listByMessage(DEFAULT_DB, message_id);

    return sendSuccess(res, {
      code: "MESSAGE_READ_LIST",
      message: "Read list retrieved",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "MESSAGE_READ_LIST_FAILED",
      message: err.message,
    });
  }
});

/**
 * 📋 LIST BY USER
 * GET /message-read/user/:user_id
 */
router.get("/message-read/user/:user_id", programDatabaseMiddleware, async (req, res) => {
  const user_id = Number(req.params.user_id);

  try {
    const data = await messageRead.listByUser(DEFAULT_DB, user_id);

    return sendSuccess(res, {
      code: "MESSAGE_READ_USER_LIST",
      message: "User read list retrieved",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "MESSAGE_READ_USER_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔍 CHECK READ
 * GET /message-read/check/:message_id/:user_id
 */
router.get("/message-read/check/:message_id/:user_id", programDatabaseMiddleware, async (req, res) => {
  const message_id = Number(req.params.message_id);
  const user_id = Number(req.params.user_id);

  try {
    const isRead = await messageRead.isRead(DEFAULT_DB, message_id, user_id);

    return sendSuccess(res, {
      code: "MESSAGE_READ_CHECK",
      message: "Read status checked",
      data: {
        isRead,
      },
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "MESSAGE_READ_CHECK_FAILED",
      message: err.message,
    });
  }
});

/**
 * ➕ MARK AS READ
 * POST /message-read
 */
router.post("/message-read", programDatabaseMiddleware, async (req, res) => {
  const { message_id, user_id } = req.body;

  if (!message_id || !user_id) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "message_id and user_id required",
    });
  }

  try {
    const id = await messageRead.markAsRead(DEFAULT_DB, {
      message_id,
      user_id,
    });

    return sendSuccess(res, {
      code: "MESSAGE_MARKED_AS_READ",
      message: "Message marked as read",
      data: {
        read_id: id,
      },

      events: [
        createNotifyEvent({
          type: "success",
          code: "MESSAGE_MARKED_AS_READ",
          message: `message=${message_id} user=${user_id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "MESSAGE_MARK_AS_READ_FAILED",
      message: err.message,
    });
  }
});

/**
 * ❌ DELETE
 * DELETE /message-read/:id
 */
router.delete("/message-read/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  try {
    await messageRead.delete(DEFAULT_DB, id);

    return sendSuccess(res, {
      code: "MESSAGE_READ_DELETED",
      message: "Read record deleted",
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "MESSAGE_READ_DELETE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ❌ DELETE BY MESSAGE
 * DELETE /message-read/message/:message_id
 */

router.delete("/message-read/message/:message_id", programDatabaseMiddleware, async (req, res) => {
  const message_id = Number(req.params.message_id);

  try {
    await messageRead.deleteByMessage(DEFAULT_DB, message_id);

    return sendSuccess(res, {
      code: "MESSAGE_READS_DELETED",
      message: "Message read records deleted",
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "MESSAGE_READS_DELETE_FAILED",
      message: err.message,
    });
  }
});

/**
 * 👥 LIST READERS
 * GET /message-read/readers/:message_id
 */
router.get("/message-read/readers/:message_id", programDatabaseMiddleware, async (req, res) => {
  const message_id = Number(req.params.message_id);

  try {
    const data = await messageRead.listReaders(DEFAULT_DB, message_id);

    return sendSuccess(res, {
      code: "MESSAGE_READERS",
      message: "Readers retrieved",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "MESSAGE_READERS_FAILED",
      message: err.message,
    });
  }
});

/**
 * 📋 LIST UNREAD
 * GET /message-read/unread/:room_id/:user_id
 */
router.get("/message-read/unread/:room_id/:user_id", programDatabaseMiddleware, async (req, res) => {
  const room_id = Number(req.params.room_id);

  const user_id = Number(req.params.user_id);

  try {
    const data = await messageRead.listUnread(DEFAULT_DB, room_id, user_id);

    return sendSuccess(res, {
      code: "MESSAGE_UNREAD",
      message: "Unread messages",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "MESSAGE_UNREAD_FAILED",
      message: err.message,
    });
  }
});

/**
 * 📊 MESSAGE STATUS
 * GET /message-read/status/:message_id
 */
router.get("/message-read/status/:message_id", programDatabaseMiddleware, async (req, res) => {
  const message_id = Number(req.params.message_id);

  try {
    const data = await messageRead.getMessageStatus(DEFAULT_DB, message_id);

    return sendSuccess(res, {
      code: "MESSAGE_STATUS",
      message: "Message status retrieved",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "MESSAGE_STATUS_FAILED",
      message: err.message,
    });
  }
});

export default router;
