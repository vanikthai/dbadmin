import { Router } from "express";
import participants from "../../models/APP4/participants.js";
import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";
import { sendSuccess, sendError, createNotifyEvent } from "../../core/response.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP4;

const router = Router();

/**
 * 📋 LIST
 * GET /participants
 */
router.get("/participants", programDatabaseMiddleware, async (req, res) => {
  try {
    const databaseName = DEFAULT_DB;

    const data = await participants.list(databaseName, req.program);

    return sendSuccess(res, {
      code: "PARTICIPANTS_LIST",
      message: "Participants list retrieved",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "PARTICIPANTS_LIST_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔍 FIND BY ID
 * GET /participants/:id
 */
router.get("/participants/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  try {
    const databaseName = DEFAULT_DB;

    const data = await participants.findById(databaseName, id);

    if (!data) {
      return sendError(res, {
        status: 404,
        code: "PARTICIPANTS_NOT_FOUND",
        message: "Participants not found",
      });
    }

    return sendSuccess(res, {
      code: "PARTICIPANTS_FOUND",
      message: "Participants retrieved successfully",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "PARTICIPANTS_FETCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔍 FIND BY NAME
 * GET /participants/search/:name
 */
router.get("/participants/search/:name", programDatabaseMiddleware, async (req, res) => {
  const name = req.params.name;

  try {
    const databaseName = DEFAULT_DB;

    const data = await participants.findByName(databaseName, name);

    return sendSuccess(res, {
      code: "PARTICIPANTS_SEARCH_RESULT",
      message: "Search completed",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "PARTICIPANTS_SEARCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * ➕ ADD NEW
 * POST /participants
 */
router.post("/participants", programDatabaseMiddleware, async (req, res) => {
  const { participants: participantsList } = req.body;

  if (!Array.isArray(participantsList)) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "participants array required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    const id = await participants.addNew(databaseName, participantsList, req.program);

    return sendSuccess(res, {
      code: "PARTICIPANTS_CREATED",
      message: "Participants created successfully",
      data: { id },
      events: [
        createNotifyEvent({
          target: "user",
          type: "success",
          code: "PARTICIPANTS_CREATED",
          message: `Participants created id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "PARTICIPANTS_CREATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ✏️ UPDATE
 * PUT /participants/:id
 */
router.put("/participants/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);
  const { participants: participantsList } = req.body;

  if (!Array.isArray(participantsList)) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "participants array required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    await participants.update(databaseName, id, participantsList);

    return sendSuccess(res, {
      code: "PARTICIPANTS_UPDATED",
      message: "Participants updated successfully",
      events: [
        createNotifyEvent({
          target: "user",
          type: "success",
          code: "PARTICIPANTS_UPDATED",
          message: `Participants updated id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "PARTICIPANTS_UPDATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ❌ DELETE
 * DELETE /participants/:id
 */
router.delete("/participants/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  try {
    const databaseName = DEFAULT_DB;

    await participants.delete(databaseName, id);

    return sendSuccess(res, {
      code: "PARTICIPANTS_DELETED",
      message: "Participants deleted successfully",
      events: [
        createNotifyEvent({
          target: "user",
          type: "error",
          code: "PARTICIPANTS_DELETED",
          message: `Participants deleted id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "PARTICIPANTS_DELETE_FAILED",
      message: err.message,
    });
  }
});

export default router;
