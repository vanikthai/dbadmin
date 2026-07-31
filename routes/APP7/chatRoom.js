// 📄 File: routes/APP7/chatRoom.js

import { Router } from "express";

import chatRoom from "../../models/APP7/chatRoom.js";

import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";

import { sendSuccess, sendError, createNotifyEvent } from "../../core/response.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP7;

const router = Router();
/**
 * 📋 LIST
 * GET /chat-room
 */
router.get("/chat-room", programDatabaseMiddleware, async (req, res) => {
  try {
    const data = await chatRoom.list(DEFAULT_DB, req.program);

    return sendSuccess(res, {
      code: "CHAT_ROOM_LIST",
      message: "Chat rooms retrieved",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAT_ROOM_LIST_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔍 DETAIL
 * GET /chat-room/detail/:id
 */
router.get("/chat-room/detail/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  try {
    const data = await chatRoom.findById(DEFAULT_DB, id);

    if (!data) {
      return sendError(res, {
        status: 404,
        code: "CHAT_ROOM_NOT_FOUND",
        message: "Chat room not found",
      });
    }

    return sendSuccess(res, {
      code: "CHAT_ROOM_FOUND",
      message: "Chat room retrieved",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAT_ROOM_FETCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔍 SEARCH
 * GET /chat-room/search/:name
 */
router.get("/chat-room/search/:name", programDatabaseMiddleware, async (req, res) => {
  try {
    const data = await chatRoom.findByName(DEFAULT_DB, req.params.name, req.program);

    return sendSuccess(res, {
      code: "CHAT_ROOM_SEARCH_RESULT",
      message: "Search completed",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAT_ROOM_SEARCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * ➕ CREATE
 * POST /chat-room
 */
router.post("/chat-room", programDatabaseMiddleware, async (req, res) => {
  const { room_name, room_type, created_by, description } = req.body;

  if (!room_name || !created_by) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "room_name and created_by required",
    });
  }

  try {
    const id = await chatRoom.addNew(
      DEFAULT_DB,
      {
        room_name,
        room_type,
        created_by,
        description,
      },
      req.program,
    );

    return sendSuccess(res, {
      code: "CHAT_ROOM_CREATED",
      message: "Chat room created",
      data: {
        room_id: id,
      },

      events: [
        createNotifyEvent({
          type: "success",
          code: "CHAT_ROOM_CREATED",
          message: `Room created id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAT_ROOM_CREATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ✏️ UPDATE
 * PUT /chat-room/:id
 */
router.put("/chat-room/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  const { room_name, room_type, description } = req.body;

  try {
    await chatRoom.update(DEFAULT_DB, id, {
      room_name,
      room_type,
      description,
    });

    return sendSuccess(res, {
      code: "CHAT_ROOM_UPDATED",
      message: "Chat room updated",

      events: [
        createNotifyEvent({
          type: "success",
          code: "CHAT_ROOM_UPDATED",
          message: `Room updated id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAT_ROOM_UPDATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ❌ DELETE
 * DELETE /chat-room/:id
 */
router.delete("/chat-room/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  try {
    await chatRoom.delete(DEFAULT_DB, id);

    return sendSuccess(res, {
      code: "CHAT_ROOM_DELETED",
      message: "Chat room deleted",

      events: [
        createNotifyEvent({
          type: "error",
          code: "CHAT_ROOM_DELETED",
          message: `Room deleted id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAT_ROOM_DELETE_FAILED",
      message: err.message,
    });
  }
});

export default router;
